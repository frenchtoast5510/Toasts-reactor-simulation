import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Gauge,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AlarmStatus,
  ControlInputs,
  DEFAULT_MOE_TOLERANCE,
  DEFAULT_REACTOR_LIMITS,
  EndingSequence,
  FaultState,
  GridLoadMode,
  HeaterMode,
  LogEntry,
  MoeTolerancePreset,
  ReactorLimitsConfig,
  ReactorState,
  RefuelStage,
  SafetyInterlocks,
  SimSpeed,
  SprayMode,
  TelemetryPoint,
  areAllSafetiesArmed,
  areScramResetConditionsSafe,
  checkRefuelReadiness,
  createDeadReactorPreset,
  createEmptyFaults,
  createHotStandbyPreset,
  createNominalPreset,
  deriveReactorLimits,
  evaluateAlarms,
  formatMoeToleranceLabel,
  getMoeToleranceMWe,
  stepPWRPhysics,
} from './simulation/pwrPhysics';
import {
  ActiveCampaignShiftState,
  CAMPAIGN_PASSKEY,
  CAMPAIGN_SHIFTS,
  CampaignSaveData,
  CampaignShiftId,
  DEFAULT_CAMPAIGN_SAVE,
  REACTOR_UPGRADES,
  UpgradeKey,
  clearCampaignCache,
  createCampaignShiftPreset,
  createInitialActiveShift,
  getShiftById,
  loadCampaignSave,
  persistCampaignSave,
} from './simulation/campaign';
import { TopAnnunciatorBar } from './components/TopAnnunciatorBar';
import { CampaignHudCard } from './components/CampaignHudCard';
import { LeftControlColumn } from './components/LeftControlColumn';
import { CenterTelemetryPanel } from './components/CenterTelemetryPanel';
import { RightSafetyPanel } from './components/RightSafetyPanel';
import { UtilitiesDrawer, UtilitiesTab } from './components/UtilitiesDrawer';
import { TutorialOverlay, TutorialStepNumber } from './components/TutorialOverlay';
import { LaunchMode, StartupSplashScreen } from './components/StartupSplashScreen';
import { DebrisCanvas } from './components/DebrisCanvas';
import { SteamPlumeCanvas } from './components/SteamPlumeCanvas';
import { ReactorEndingOverlay } from './components/ReactorEndingOverlay';
import { FaultRepairModal } from './components/FaultRepairModal';
import { alarmAudio } from './utils/alarmAudio';
import { LayoutPreference, useDeviceLayout } from './utils/deviceLayout';

const FIXED_DT = 1 / 60;

function createEmptyAlarmFlags(): Record<keyof AlarmStatus, boolean> {
  return {
    highFlux: false,
    highTemp: false,
    overpressure: false,
    lowFlow: false,
    sgLowLevel: false,
    safetyBypass: false,
    scramActive: false,
  };
}

export default function App() {
  const initial = useMemo(() => createNominalPreset(), []);

  const [splashOpen, setSplashOpen] = useState<boolean>(true);
  const [hasSelectedMode, setHasSelectedMode] = useState<boolean>(false);
  const [simSpeed, setSimSpeed] = useState<SimSpeed>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [ambientHumMuted, setAmbientHumMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.65);
  const [campaignSave, setCampaignSave] = useState<CampaignSaveData>(() => loadCampaignSave());
  const [activeShiftState, setActiveShiftState] = useState<ActiveCampaignShiftState | null>(null);
  const [splashModeTab, setSplashModeTab] = useState<'arcade' | 'campaign'>('arcade');
  const [limits, setLimits] = useState<ReactorLimitsConfig>(DEFAULT_REACTOR_LIMITS);
  const derivedLimits = useMemo(
    () => deriveReactorLimits(limits, campaignSave.upgrades),
    [limits, campaignSave.upgrades]
  );
  const [reactorAutoMode, setReactorAutoMode] = useState<boolean>(false);
  const [autoMatchGrid, setAutoMatchGrid] = useState<boolean>(false);
  const [endingSequence, setEndingSequence] = useState<EndingSequence>(null);
  const [endingModalOpen, setEndingModalOpen] = useState<boolean>(false);
  const [shockwaveActive, setShockwaveActive] = useState<boolean>(false);
  const [repairFaultKey, setRepairFaultKey] = useState<keyof FaultState | null>(null);
  const [mutedAlarms, setMutedAlarms] = useState<Record<keyof AlarmStatus, boolean>>(
    createEmptyAlarmFlags
  );
  const [ackedAlarms, setAckedAlarms] = useState<Record<keyof AlarmStatus, boolean>>(
    createEmptyAlarmFlags
  );
  const [reactorState, setReactorState] = useState<ReactorState>(initial.state);
  const [controls, setControls] = useState<ControlInputs>(initial.controls);
  const [faults, setFaults] = useState<FaultState>(initial.faults);
  const [interlocks, setInterlocks] = useState<SafetyInterlocks>(initial.interlocks);
  const [flowPhase, setFlowPhase] = useState<number>(0);
  const [steamPhase, setSteamPhase] = useState<number>(0);
  const [turbineAngle, setTurbineAngle] = useState<number>(0);

  const [layoutPreference, setLayoutPreference] = useState<LayoutPreference>('auto');
  const { detectedLayout, activeLayout } = useDeviceLayout(layoutPreference);
  const [mobileTab, setMobileTab] = useState<'controls' | 'gauges' | 'schematic' | 'safeties'>(
    'controls'
  );
  const [tabletRightTab, setTabletRightTab] = useState<'schematic' | 'safeties'>('schematic');
  const [moeTolerance, setMoeTolerance] = useState<MoeTolerancePreset>(DEFAULT_MOE_TOLERANCE);
  const [refuelStage, setRefuelStage] = useState<RefuelStage>(null);
  const [refuelProgress, setRefuelProgress] = useState<number>(0);
  const [prepForRefuel, setPrepForRefuel] = useState<boolean>(false);

  const [tutorialOpen, setTutorialOpen] = useState<boolean>(false);
  const [tutorialStep, setTutorialStep] = useState<TutorialStepNumber>(1);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerTab, setDrawerTab] = useState<UtilitiesTab>('faults');
  const [blowoutFlash, setBlowoutFlash] = useState<boolean>(false);
  const [blowoutShake, setBlowoutShake] = useState<boolean>(false);

  const [history, setHistory] = useState<TelemetryPoint[]>(() => [
    {
      t: 0,
      power: initial.state.thermalPower,
      outletTemp: initial.state.coreOutletTemp,
      pressure: initial.state.primaryPressure,
      electricalOutput: initial.state.electricalOutput,
    },
  ]);

  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 1,
      simTime: 0,
      severity: 'INFO',
      message: 'TWR-1 console ready. Select an operating mode to begin.',
    },
  ]);

  const stateRef = useRef<ReactorState>(initial.state);
  const controlsRef = useRef<ControlInputs>(initial.controls);
  const faultsRef = useRef<FaultState>(initial.faults);
  const interlocksRef = useRef<SafetyInterlocks>(initial.interlocks);
  const limitsRef = useRef<ReactorLimitsConfig>(DEFAULT_REACTOR_LIMITS);
  const derivedLimitsRef = useRef(derivedLimits);
  const moeToleranceRef = useRef<MoeTolerancePreset>(DEFAULT_MOE_TOLERANCE);
  const campaignSaveRef = useRef<CampaignSaveData>(campaignSave);
  const activeShiftRef = useRef<ActiveCampaignShiftState | null>(null);
  const refuelingActiveRef = useRef<boolean>(false);
  const prepForRefuelRef = useRef<boolean>(false);
  const refuelTimerRef = useRef<number | null>(null);
  const moeTrackerRef = useRef<{ wasOut: boolean; outDuration: number; lastLogTime: number }>({
    wasOut: false,
    outDuration: 0,
    lastLogTime: -20,
  });
  const speedRef = useRef<SimSpeed>(0);
  const lastNonZeroSpeedRef = useRef<SimSpeed>(1);
  const mutedRef = useRef<boolean>(false);
  const ambientHumMutedRef = useRef<boolean>(false);
  const volumeRef = useRef<number>(0.65);
  const reactorAutoModeRef = useRef<boolean>(false);
  const autoMatchGridRef = useRef<boolean>(false);
  const endingSequenceRef = useRef<EndingSequence>(null);
  const mutedAlarmsRef = useRef<Record<keyof AlarmStatus, boolean>>(createEmptyAlarmFlags());
  const ackedAlarmsRef = useRef<Record<keyof AlarmStatus, boolean>>(createEmptyAlarmFlags());
  const flowPhaseRef = useRef<number>(0);
  const steamPhaseRef = useRef<number>(0);
  const turbineAngleRef = useRef<number>(0);
  const lastSampleTimeRef = useRef<number>(0);
  const prevAlarmsRef = useRef<AlarmStatus>(
    evaluateAlarms(initial.state, initial.interlocks, DEFAULT_REACTOR_LIMITS, campaignSave.upgrades)
  );
  const nextLogIdRef = useRef<number>(2);

  useEffect(() => {
    speedRef.current = simSpeed;
    if (simSpeed > 0) {
      lastNonZeroSpeedRef.current = simSpeed;
    }
  }, [simSpeed]);

  useEffect(() => {
    mutedRef.current = muted;
    alarmAudio.setMasterOutput(muted, volumeRef.current);
  }, [muted]);

  useEffect(() => {
    ambientHumMutedRef.current = ambientHumMuted;
  }, [ambientHumMuted]);

  useEffect(() => {
    limitsRef.current = limits;
    derivedLimitsRef.current = derivedLimits;
  }, [limits, derivedLimits]);

  useEffect(() => {
    moeToleranceRef.current = moeTolerance;
  }, [moeTolerance]);

  useEffect(() => {
    campaignSaveRef.current = campaignSave;
    persistCampaignSave(campaignSave);
  }, [campaignSave]);

  const awardCampaignCredits = useCallback(
    (
      rawAmount: number,
      completedShiftId?: CampaignShiftId,
      applyPasskeyBonus = true,
      savedCoreFuelOverride?: number
    ): number => {
      const mult = applyPasskeyBonus && campaignSaveRef.current.passkeyUnlocked ? 1.15 : 1;
      const finalAmount = Math.max(0, Math.round(rawAmount * mult));
      if (finalAmount <= 0 && !completedShiftId && savedCoreFuelOverride === undefined) {
        return 0;
      }
      setCampaignSave((prev) => {
        const nextCompleted =
          completedShiftId && !prev.completedShifts.includes(completedShiftId)
            ? [...prev.completedShifts, completedShiftId]
            : prev.completedShifts;
        const next: CampaignSaveData = {
          ...prev,
          credits: prev.credits + finalAmount,
          lifetimeEarnings: prev.lifetimeEarnings + finalAmount,
          completedShifts: nextCompleted,
          savedCoreFuel:
            savedCoreFuelOverride !== undefined
              ? Math.max(0, Math.min(100, savedCoreFuelOverride))
              : prev.savedCoreFuel,
        };
        campaignSaveRef.current = next;
        return next;
      });
      return finalAmount;
    },
    []
  );

  const applyCampaignPenalty = useCallback((rawAmount: number): number => {
    const penalty = Math.max(0, Math.round(rawAmount));
    if (penalty <= 0) return 0;
    const prevCredits = campaignSaveRef.current.credits;
    const deducted = Math.min(prevCredits, penalty);
    setCampaignSave((prev) => {
      const nextCredits = Math.max(0, prev.credits - penalty);
      const next: CampaignSaveData = {
        ...prev,
        credits: nextCredits,
        lifetimePenalties: prev.lifetimePenalties + penalty,
      };
      campaignSaveRef.current = next;
      return next;
    });
    return deducted > 0 ? deducted : penalty;
  }, []);

  useEffect(() => {
    return () => {
      if (refuelTimerRef.current !== null) {
        window.clearInterval(refuelTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    volumeRef.current = volume;
    alarmAudio.setMasterOutput(mutedRef.current, volume);
  }, [volume]);

  useEffect(() => {
    reactorAutoModeRef.current = reactorAutoMode;
  }, [reactorAutoMode]);

  useEffect(() => {
    autoMatchGridRef.current = autoMatchGrid;
  }, [autoMatchGrid]);

  useEffect(() => {
    endingSequenceRef.current = endingSequence;
  }, [endingSequence]);

  useEffect(() => {
    mutedAlarmsRef.current = mutedAlarms;
  }, [mutedAlarms]);

  useEffect(() => {
    ackedAlarmsRef.current = ackedAlarms;
  }, [ackedAlarms]);

  useEffect(() => {
    const unlock = () => {
      alarmAudio.unlock();
      alarmAudio.setMasterOutput(mutedRef.current, volumeRef.current);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const appendLog = useCallback(
    (simTime: number, severity: LogEntry['severity'], message: string) => {
      const id = nextLogIdRef.current++;
      setLogs((prev) => [{ id, simTime, severity, message }, ...prev].slice(0, 120));
    },
    []
  );

  useEffect(() => {
    let rafId = 0;
    let lastFrameMs = performance.now();
    let accumulator = 0;

    const tick = (nowMs: number) => {
      const realDelta = Math.min(0.1, Math.max(0, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      const speed = speedRef.current;
      if (speed > 0 || stateRef.current.coreFailed) {
        const effectiveSpeed = stateRef.current.coreFailed ? 1 : speed;
        accumulator += realDelta * effectiveSpeed;

        let currentState = stateRef.current;
        let currentControls = controlsRef.current;
        const currentFaults = faultsRef.current;
        const currentInterlocks = interlocksRef.current;
        let stepped = false;

        let substeps = 0;
        const maxSubsteps = 8;

        while (accumulator >= FIXED_DT && substeps < maxSubsteps) {
          const prevRod = currentState.rodInsertion;
          const result = stepPWRPhysics(
            currentState,
            currentControls,
            currentFaults,
            currentInterlocks,
            FIXED_DT,
            {
              reactorAutoMode: activeShiftRef.current ? false : reactorAutoModeRef.current,
              autoMatchGrid: autoMatchGridRef.current,
              endingSequence: activeShiftRef.current ? null : endingSequenceRef.current,
              limits: limitsRef.current,
              moeTolerance: moeToleranceRef.current,
              refuelingActive: refuelingActiveRef.current,
              prepForRefuel: prepForRefuelRef.current,
              upgrades: campaignSaveRef.current.upgrades,
            }
          );
          currentState = result.nextState;
          currentControls = result.nextControls;

          if (prepForRefuelRef.current && checkRefuelReadiness(currentState).canRefuel) {
            prepForRefuelRef.current = false;
            setPrepForRefuel(false);
            alarmAudio.playTutorialStepChime(mutedRef.current, volumeRef.current);
            appendLog(
              currentState.simTime,
              'INFO',
              'REFUEL READY: Core power <= 15%, rods >= 60%, temp < 180°C. Click REFUEL CORE.'
            );
          }

          const flowVelocity = currentState.coreFailed
            ? 0
            : currentState.pumpSpeed < 1
            ? 0
            : Math.max(0.08, currentState.effectiveFlowPct / 100);
          flowPhaseRef.current =
            (flowPhaseRef.current + flowVelocity * FIXED_DT * 48) % 16;

          const steamVelocity = currentState.coreFailed
            ? 0
            : Math.max(0, currentState.steamFlowPct / 100);
          steamPhaseRef.current =
            (steamPhaseRef.current + steamVelocity * FIXED_DT * 54) % 14;

          const rpmVelocity = currentState.turbineRpm / 1800;
          turbineAngleRef.current =
            (turbineAngleRef.current + rpmVelocity * FIXED_DT * 480) % 360;

          if (
            !currentState.coreFailed &&
            !currentState.scramActive &&
            Math.abs(currentState.rodInsertion - prevRod) > 0.015
          ) {
            alarmAudio.playRodStepperTick(
              currentState.rodInsertion < prevRod ? 'out' : 'in',
              mutedRef.current,
              volumeRef.current
            );
          }

          if (result.triggeredScramReason) {
            appendLog(
              currentState.simTime,
              'CRIT',
              `AUTO SCRAM TRIPPED: ${result.triggeredScramReason}`
            );
          }

          if (result.triggeredFailureReason) {
            appendLog(
              currentState.simTime,
              'CRIT',
              `CATASTROPHIC FAILURE: ${result.triggeredFailureReason}`
            );
            endingSequenceRef.current = null;
            setEndingSequence(null);
            alarmAudio.playExplosionBoom(mutedRef.current, volumeRef.current);
            setBlowoutFlash(true);
            setBlowoutShake(true);
            setShockwaveActive(true);
            setTimeout(() => setBlowoutFlash(false), 880);
            setTimeout(() => setBlowoutShake(false), 1080);
            setTimeout(() => setShockwaveActive(false), 980);
            setTimeout(() => setEndingModalOpen(true), 920);
          }

          if (
            !currentState.coreFailed &&
            !currentState.scramActive &&
            !refuelingActiveRef.current &&
            (currentState.thermalPower > 5 || currentState.electricalOutput > 10)
          ) {
            const bandMWe = getMoeToleranceMWe(
              currentControls.gridDemand,
              moeToleranceRef.current,
              campaignSaveRef.current.upgrades.moeGovernor
            );
            const isOutOfBand =
              currentFaults.gridLoadRejection ||
              Math.abs(currentState.electricalOutput - currentControls.gridDemand) > bandMWe;
            const tracker = moeTrackerRef.current;
            if (isOutOfBand) {
              tracker.outDuration += FIXED_DT;
              if (
                !tracker.wasOut &&
                tracker.outDuration >= 2.5 &&
                currentState.simTime - tracker.lastLogTime >= 10
              ) {
                tracker.wasOut = true;
                tracker.lastLogTime = currentState.simTime;
                appendLog(
                  currentState.simTime,
                  'WARN',
                  `MOE EXCURSION: Output ${currentState.electricalOutput.toFixed(0)} MWe outside Target ${currentControls.gridDemand} +/- ${bandMWe} MWe band.`
                );
              }
            } else {
              tracker.outDuration = 0;
              if (tracker.wasOut) {
                tracker.wasOut = false;
                appendLog(
                  currentState.simTime,
                  'INFO',
                  `MOE RESTORED: Output ${currentState.electricalOutput.toFixed(0)} MWe inside Target ${currentControls.gridDemand} +/- ${bandMWe} MWe band.`
                );
              }
            }
          }

          if (activeShiftRef.current && activeShiftRef.current.status === 'running') {
            const shiftDef = getShiftById(activeShiftRef.current.shiftId);
            const nextShift: ActiveCampaignShiftState = {
              ...activeShiftRef.current,
              elapsedSec: activeShiftRef.current.elapsedSec + FIXED_DT,
              nextFaultCooldownSec: Math.max(
                0,
                activeShiftRef.current.nextFaultCooldownSec - FIXED_DT
              ),
            };

            let updatedFaultsForShift = faultsRef.current;
            const activeFaultKeysNow = (
              Object.keys(updatedFaultsForShift) as (keyof FaultState)[]
            ).filter((k) => updatedFaultsForShift[k]);
            const maxConcurrentFaults = shiftDef.requiredFaultsCleared >= 2 ? 2 : 1;

            if (
              shiftDef.faultPool.length > 0 &&
              activeFaultKeysNow.length < maxConcurrentFaults &&
              !currentState.coreFailed &&
              !currentState.scramActive &&
              !refuelingActiveRef.current &&
              nextShift.nextFaultCooldownSec <= 0
            ) {
              const availableFaults = shiftDef.faultPool.filter(
                (fk) => !updatedFaultsForShift[fk]
              );
              if (availableFaults.length > 0) {
                const guaranteeTime =
                  shiftDef.shiftDurationSec * (0.22 + nextShift.faultsSpawnedCount * 0.24);
                const needsGuaranteedSpawn =
                  nextShift.faultsSpawnedCount < shiftDef.requiredFaultsCleared &&
                  nextShift.elapsedSec >= guaranteeTime;
                const loadFactor = 0.65 + 0.5 * (currentState.thermalPower / 100);
                const dampener = Math.max(
                  0.2,
                  1 - campaignSaveRef.current.upgrades.faultDampener * 0.2
                );
                const organicProb = shiftDef.randomFaultRisk * loadFactor * dampener * FIXED_DT;

                if (needsGuaranteedSpawn || (shiftDef.randomFaultRisk > 0 && Math.random() < organicProb)) {
                  const chosen =
                    availableFaults[Math.floor(Math.random() * availableFaults.length)];
                  updatedFaultsForShift = {
                    ...updatedFaultsForShift,
                    [chosen]: true,
                  };
                  nextShift.faultsSpawnedCount += 1;
                  nextShift.nextFaultCooldownSec = 22 + Math.random() * 14;
                  faultsRef.current = updatedFaultsForShift;
                  setFaults(updatedFaultsForShift);
                  alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);

                  const faultTitles: Record<keyof FaultState, string> = {
                    pumpTrip: 'Primary Coolant Pump Trip',
                    pumpCavitation: 'Primary Pump Seal / Cavitation',
                    steamLineLeak: 'Steam Generator Tube / Steam Leak',
                    controlRodStuck: 'Control Rod Drive (CRD) Jam',
                    condenserVacuumDegradation: 'Condenser Vacuum Degradation',
                    pressurizerFault: 'Pressurizer Heater / Relief Fault',
                    gridLoadRejection: 'Grid Tie / Load Rejection',
                    sensorDrift: 'Primary Sensor Instrumentation Drift',
                  };
                  appendLog(
                    currentState.simTime,
                    'WARN',
                    `ORGANIC FAULT DETECTED: ${faultTitles[chosen]}. Repair manually for +${shiftDef.faultRepairBonus} Cr.`
                  );
                }
              }
            }

            const effectiveTarget = shiftDef.timedTargetMWe ?? currentControls.gridDemand;
            const effMoe = getMoeToleranceMWe(
              effectiveTarget,
              moeToleranceRef.current,
              campaignSaveRef.current.upgrades.moeGovernor
            );
            const limCheck = derivedLimitsRef.current;
            const thermalBalancedNow =
              !shiftDef.requireThermalBalance ||
              (currentState.coreOutletTemp >= limCheck.tempSafeMin &&
                currentState.coreOutletTemp <= limCheck.tempSafeMax &&
                currentState.primaryPressure >= limCheck.pressureSafeMin &&
                currentState.primaryPressure <= limCheck.pressureSafeMax);

            const inShiftBand =
              !currentState.coreFailed &&
              !currentState.scramActive &&
              !refuelingActiveRef.current &&
              !updatedFaultsForShift.gridLoadRejection &&
              thermalBalancedNow &&
              Math.abs(currentState.electricalOutput - effectiveTarget) <= effMoe;

            if (inShiftBand) {
              nextShift.inBandSec += FIXED_DT;
              const buckets = Math.floor(nextShift.inBandSec / 10);
              if (buckets > nextShift.steadyPayoutBuckets) {
                const rawEarned =
                  (buckets - nextShift.steadyPayoutBuckets) * shiftDef.steadyBonusPer10s;
                const earned = awardCampaignCredits(rawEarned);
                nextShift.steadyPayoutBuckets = buckets;
                nextShift.shiftCreditsEarned += earned;
                appendLog(
                  currentState.simTime,
                  'INFO',
                  `MOE STEADY BONUS: +${earned} Cr earned for holding target band.`
                );
              }
            }

            const hasActiveFaultsNow = Object.values(updatedFaultsForShift).some(Boolean);
            if (currentState.coreFailed) {
              const penalty = Math.round(shiftDef.failurePenalty * 1.75);
              applyCampaignPenalty(penalty);
              nextShift.status = 'failed';
              nextShift.shiftPenaltyApplied = penalty;
              nextShift.failureReason = 'CONTAINMENT FAILURE';
              appendLog(
                currentState.simTime,
                'CRIT',
                `CAMPAIGN ${shiftDef.code} FAILED: Containment failure (-${penalty} Cr penalty).`
              );
            } else if (currentState.scramActive) {
              const penalty = Math.round(shiftDef.failurePenalty * 1.15);
              applyCampaignPenalty(penalty);
              nextShift.status = 'failed';
              nextShift.shiftPenaltyApplied = penalty;
              nextShift.failureReason = 'SCRAM TRIPPED';
              appendLog(
                currentState.simTime,
                'CRIT',
                `CAMPAIGN ${shiftDef.code} FAILED: SCRAM triggered during contract (-${penalty} Cr penalty).`
              );
            } else if (
              nextShift.inBandSec >= shiftDef.requiredInBandSec &&
              nextShift.elapsedSec >= shiftDef.requiredElapsedSec &&
              nextShift.faultsRepairedCount >= shiftDef.requiredFaultsCleared &&
              currentState.coreFuel >= shiftDef.minFuelPct &&
              !hasActiveFaultsNow
            ) {
              const payout = awardCampaignCredits(
                shiftDef.basePayout,
                shiftDef.id,
                true,
                currentState.coreFuel
              );
              nextShift.status = 'completed';
              nextShift.shiftCreditsEarned += payout;
              alarmAudio.playTutorialStepChime(mutedRef.current, volumeRef.current);
              appendLog(
                currentState.simTime,
                'INFO',
                `CAMPAIGN ${shiftDef.code} COMPLETED: ${shiftDef.title} cleared! Contract payout +${payout} Cr.`
              );
            } else if (nextShift.elapsedSec >= shiftDef.shiftDurationSec) {
              const penalty = shiftDef.failurePenalty;
              applyCampaignPenalty(penalty);
              nextShift.status = 'failed';
              nextShift.shiftPenaltyApplied = penalty;
              nextShift.failureReason = hasActiveFaultsNow
                ? 'UNRESOLVED PLANT FAULTS'
                : nextShift.faultsRepairedCount < shiftDef.requiredFaultsCleared
                ? 'REQUIRED FAULTS NOT CLEARED'
                : currentState.coreFuel < shiftDef.minFuelPct
                ? 'CORE FUEL BELOW MINIMUM'
                : 'SHIFT TIMER EXPIRED';
              appendLog(
                currentState.simTime,
                'WARN',
                `CAMPAIGN ${shiftDef.code} FAILED: ${nextShift.failureReason} (-${penalty} Cr penalty).`
              );
            }

            activeShiftRef.current = nextShift;
          }

          if (
            !currentState.coreFailed &&
            currentState.simTime - lastSampleTimeRef.current >= 0.5
          ) {
            lastSampleTimeRef.current = currentState.simTime;
            const pt: TelemetryPoint = {
              t: currentState.simTime,
              power: currentState.thermalPower,
              outletTemp:
                currentState.coreOutletTemp + currentState.sensorOutletTempOffset,
              pressure:
                currentState.primaryPressure + currentState.sensorPressureOffset,
              electricalOutput: currentState.electricalOutput,
            };
            const cutoff = currentState.simTime - 120;
            setHistory((prev) => {
              const filtered = prev.filter((item) => item.t >= cutoff);
              return [...filtered, pt];
            });
          }

          accumulator -= FIXED_DT;
          substeps++;
          stepped = true;
        }

        if (stepped) {
          stateRef.current = currentState;
          if (currentControls !== controlsRef.current) {
            controlsRef.current = currentControls;
            setControls(currentControls);
          }
          setReactorState(currentState);
          if (activeShiftRef.current) {
            setActiveShiftState({ ...activeShiftRef.current });
          }
          setFlowPhase(flowPhaseRef.current);
          setSteamPhase(steamPhaseRef.current);
          setTurbineAngle(turbineAngleRef.current);

          alarmAudio.updateAmbientHum(
            currentState.turbineRpm / 1800,
            currentState.pumpSpeed / 100,
            currentState.electricalOutput / 1000,
            mutedRef.current,
            volumeRef.current,
            true,
            ambientHumMutedRef.current
          );

          const sprayOn =
            !currentState.coreFailed &&
            (currentControls.sprayMode === 'open' ||
              currentFaults.pressurizerFault ||
              (currentControls.sprayMode === 'auto' &&
                currentState.primaryPressure > derivedLimitsRef.current.pressureSafeMax - 3))
              ? 0.55
              : 0;
          const limNow = derivedLimitsRef.current;
          const warnPress =
            limNow.pressureSafeMax + (limNow.scramPressure - limNow.pressureSafeMax) * 0.35;
          const rupturePress = limNow.rupturePressure;
          const blowoutProgressTick =
            !currentState.coreFailed &&
            (endingSequenceRef.current === 'blowout' || currentState.primaryPressure > warnPress)
              ? Math.max(
                  endingSequenceRef.current === 'blowout' ? 0.12 : 0,
                  Math.min(
                    1,
                    (currentState.primaryPressure - warnPress) /
                      Math.max(10, rupturePress - warnPress)
                  )
                )
              : 0;
          const blowoutSteam = !currentState.coreFailed
            ? Math.max(blowoutProgressTick, currentFaults.steamLineLeak ? 0.35 : 0)
            : 0;

          alarmAudio.updateSteamAndSprayHiss(
            sprayOn,
            blowoutSteam,
            mutedRef.current,
            volumeRef.current,
            true,
            ambientHumMutedRef.current
          );

          alarmAudio.updatePostAccidentFire(
            currentState.coreFailed,
            mutedRef.current,
            volumeRef.current
          );

          const nextAlarms = evaluateAlarms(
            currentState,
            currentInterlocks,
            limitsRef.current,
            campaignSaveRef.current.upgrades
          );
          const prevAlarms = prevAlarmsRef.current;

          const alarmLabels: Record<keyof AlarmStatus, string> = {
            highFlux: 'TWR-1 High Neutron Flux',
            highTemp: 'TWR-1 High Core Outlet Temperature',
            overpressure: 'TWR-1 Primary Loop Pressure Deviation',
            lowFlow: 'TWR-1 Low Primary Coolant Flow',
            sgLowLevel: 'TWR-1 Steam Generator Low Water Level',
            safetyBypass: 'TWR-1 Auto Protection Bypass Active',
            scramActive: 'TWR-1 Automatic SCRAM Active',
          };

          let scramKlaxon = currentState.coreFailed && !mutedAlarmsRef.current.scramActive;
          let processBuzzer = false;
          let advisoryChime = false;
          let ackChanged = false;
          const nextAcked = { ...ackedAlarmsRef.current };

          (Object.keys(nextAlarms) as (keyof AlarmStatus)[]).forEach((key) => {
            const sev = nextAlarms[key];

            if (sev === 'ok' && nextAcked[key]) {
              nextAcked[key] = false;
              ackChanged = true;
            }

            const isTileSilenced =
              mutedAlarmsRef.current[key] || (key !== 'scramActive' && nextAcked[key]);

            if (sev === 'red' && !isTileSilenced) {
              scramKlaxon = true;
            } else if (sev === 'amber' && !isTileSilenced) {
              if (key === 'sgLowLevel' || key === 'safetyBypass') {
                advisoryChime = true;
              } else {
                processBuzzer = true;
              }
            }

            if (!currentState.coreFailed && sev !== prevAlarms[key]) {
              if (sev === 'red' && key !== 'scramActive') {
                appendLog(
                  currentState.simTime,
                  'CRIT',
                  `ALARM: ${alarmLabels[key]} CRITICAL`
                );
              } else if (sev === 'amber') {
                appendLog(
                  currentState.simTime,
                  'WARN',
                  `WARNING: ${alarmLabels[key]}`
                );
              } else if (sev === 'ok' && prevAlarms[key] !== 'ok') {
                appendLog(
                  currentState.simTime,
                  'INFO',
                  `CLEARED: ${alarmLabels[key]}`
                );
              }
            }
          });

          if (ackChanged) {
            ackedAlarmsRef.current = nextAcked;
            setAckedAlarms(nextAcked);
          }

          prevAlarmsRef.current = nextAlarms;

          alarmAudio.updateAlarmVoices(
            { scramKlaxon, processBuzzer, advisoryChime },
            mutedRef.current,
            volumeRef.current
          );
        }
      } else {
        alarmAudio.updateAmbientHum(0, 0, 0, mutedRef.current, volumeRef.current, false);
        alarmAudio.updateSteamAndSprayHiss(0, 0, mutedRef.current, volumeRef.current, false);
        alarmAudio.updatePostAccidentFire(false, mutedRef.current, volumeRef.current);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [appendLog, awardCampaignCredits, applyCampaignPenalty]);

  const applyPreset = useCallback(
    (
      presetFactory: () => {
        state: ReactorState;
        controls: ControlInputs;
        faults: FaultState;
        interlocks: SafetyInterlocks;
      },
      label: string
    ) => {
      alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
      const preset = presetFactory();
      stateRef.current = preset.state;
      controlsRef.current = preset.controls;
      faultsRef.current = preset.faults;
      interlocksRef.current = preset.interlocks;
      lastSampleTimeRef.current = 0;
      prevAlarmsRef.current = evaluateAlarms(
        preset.state,
        preset.interlocks,
        limitsRef.current,
        campaignSaveRef.current.upgrades
      );

      const cleanFlags = createEmptyAlarmFlags();
      mutedAlarmsRef.current = cleanFlags;
      ackedAlarmsRef.current = cleanFlags;
      setMutedAlarms(cleanFlags);
      setAckedAlarms(cleanFlags);

      if (refuelTimerRef.current !== null) {
        window.clearInterval(refuelTimerRef.current);
        refuelTimerRef.current = null;
      }
      refuelingActiveRef.current = false;
      prepForRefuelRef.current = false;
      setRefuelStage(null);
      setRefuelProgress(0);
      setPrepForRefuel(false);
      moeTrackerRef.current = { wasOut: false, outDuration: 0, lastLogTime: -20 };

      reactorAutoModeRef.current = false;
      autoMatchGridRef.current = false;
      endingSequenceRef.current = null;
      setReactorAutoMode(false);
      setAutoMatchGrid(false);
      setEndingSequence(null);
      setEndingModalOpen(false);
      setShockwaveActive(false);
      setRepairFaultKey(null);

      setBlowoutFlash(false);
      setBlowoutShake(false);
      setReactorState(preset.state);
      setControls(preset.controls);
      setFaults(preset.faults);
      setInterlocks(preset.interlocks);
      setSimSpeed(1);
      setHistory([
        {
          t: 0,
          power: preset.state.thermalPower,
          outletTemp: preset.state.coreOutletTemp,
          pressure: preset.state.primaryPressure,
          electricalOutput: preset.state.electricalOutput,
        },
      ]);
      appendLog(0, 'INFO', `TWR-1 initialized: ${label}.`);
    },
    [appendLog]
  );

  const createScaledNominalPreset = useCallback(() => {
    const base = createNominalPreset();
    const d = derivedLimitsRef.current;
    const isStandardNominal =
      Math.abs(d.nominalPower - 100) < 0.1 &&
      Math.abs(d.nominalOutletTemp - 325) < 0.1 &&
      Math.abs(d.nominalPressure - 155) < 0.1;
    if (isStandardNominal) return base;

    const pwr = d.nominalPower;
    const avgT = d.nominalAvgTemp;
    const deltaT = 35.0 * (pwr / 100.0);
    const inletT = Math.max(30, avgT - deltaT / 2);
    const outletT = avgT + deltaT / 2;
    const eqXenon = Math.max(0, Math.min(100, (0.01125 * pwr * 0.35) / (0.005 + 0.0000625 * pwr)));
    const modFb = -15 * (avgT - 290.0);
    const dopFb = -3.5 * pwr;
    const xenFb = -20.7142857 * eqXenon;
    const eqRod = Math.round(Math.max(0, Math.min(97, 42.7 + (modFb + dopFb + xenFb) / 125)) * 10) / 10;
    const eqMWe = Math.min(d.maxElectricalMWe, Math.round(pwr * 10));
    const eqValve = Math.round(Math.min(100, Math.max(0, (eqMWe / 1000) * 74.1 * (68.0 / d.nominalSgPressure))) * 10) / 10;

    return {
      ...base,
      state: {
        ...base.state,
        fissionPower: pwr * 0.945,
        decayHeat: pwr * 0.055,
        thermalPower: pwr,
        precursor: pwr * 0.945,
        rodInsertion: eqRod,
        coreInletTemp: inletT,
        coreOutletTemp: outletT,
        coreAvgTemp: avgT,
        primaryPressure: d.nominalPressure,
        sgPressure: d.nominalSgPressure,
        turbineValveActual: eqValve,
        steamFlowPct: pwr,
        electricalOutput: eqMWe,
        xenonLevel: eqXenon,
        iodineLevel: pwr * 0.35,
        coreFuel: 100.0,
        moeInBandTime: 0,
        moeOutOfBandTime: 0,
      },
      controls: {
        ...base.controls,
        targetRodInsertion: eqRod,
        turbineValve: eqValve,
        gridDemand: Math.min(d.maxGridDemand, Math.round(eqMWe / 25) * 25),
      },
    };
  }, []);

  const handleResetToNominal = useCallback(() => {
    applyPreset(createScaledNominalPreset, 'Nominal Operations (Stabilized in Green Zone)');
  }, [applyPreset, createScaledNominalPreset]);

  const handleSelectLaunchMode = useCallback(
    (mode: LaunchMode) => {
      alarmAudio.unlock();
      setHasSelectedMode(true);
      setSplashOpen(false);
      setSplashModeTab('arcade');
      activeShiftRef.current = null;
      setActiveShiftState(null);
      if (mode === 'nominal') {
        setTutorialOpen(false);
        applyPreset(createScaledNominalPreset, 'Nominal Operations (100% Power / 1.00 GW)');
      } else if (mode === 'cold') {
        setTutorialOpen(false);
        applyPreset(createDeadReactorPreset, 'Dead Reactor (0% Power / Cold Shutdown)');
      } else {
        applyPreset(createDeadReactorPreset, 'Guided Cold Startup Tutorial (Dead Reactor)');
        setTutorialStep(1);
        setTutorialOpen(true);
      }
    },
    [applyPreset, createScaledNominalPreset]
  );

  const handleSelectCampaignShift = useCallback(
    (shiftId: CampaignShiftId) => {
      alarmAudio.unlock();
      const shift = getShiftById(shiftId);
      setHasSelectedMode(true);
      setSplashOpen(false);
      setSplashModeTab('campaign');
      setTutorialOpen(false);
      setLimits(DEFAULT_REACTOR_LIMITS);
      limitsRef.current = DEFAULT_REACTOR_LIMITS;
      derivedLimitsRef.current = deriveReactorLimits(
        DEFAULT_REACTOR_LIMITS,
        campaignSaveRef.current.upgrades
      );
      setMoeTolerance(shift.moePreset);
      moeToleranceRef.current = shift.moePreset;
      setDrawerTab((prev) => (prev === 'faults' || prev === 'endings' ? 'career' : prev));

      applyPreset(
        () => createCampaignShiftPreset(shift, campaignSaveRef.current.upgrades),
        `Campaign ${shift.code}: ${shift.title} (${shift.initialGridDemand} MWe)`
      );
      const initialShift = createInitialActiveShift(shiftId);
      activeShiftRef.current = initialShift;
      setActiveShiftState(initialShift);
    },
    [applyPreset]
  );

  const handleBuyUpgrade = useCallback(
    (key: UpgradeKey) => {
      const def = REACTOR_UPGRADES.find((u) => u.key === key);
      if (!def) return;
      const current = campaignSaveRef.current;
      const level = current.upgrades[key];
      if (level >= def.maxLevel) return;
      const cost = def.costs[level];
      if (current.credits < cost) return;

      alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
      alarmAudio.playTutorialStepChime(mutedRef.current, volumeRef.current);
      const nextUpgrades = {
        ...current.upgrades,
        [key]: level + 1,
      };
      const nextSave: CampaignSaveData = {
        ...current,
        credits: current.credits - cost,
        upgrades: nextUpgrades,
      };
      campaignSaveRef.current = nextSave;
      derivedLimitsRef.current = deriveReactorLimits(limitsRef.current, nextUpgrades);
      setCampaignSave(nextSave);
      appendLog(
        stateRef.current.simTime,
        'INFO',
        `UPGRADE INSTALLED: ${def.name} upgraded to Lv ${level + 1}/${def.maxLevel} (-${cost} Cr).`
      );
    },
    [appendLog]
  );

  const handleGrantTestCredits = useCallback(
    (amount: number) => {
      if (activeShiftRef.current !== null) return;
      alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
      awardCampaignCredits(amount, undefined, false);
      appendLog(
        stateRef.current.simTime,
        'INFO',
        `ARCADE STIPEND: +${amount} Cr added to operator balance.`
      );
    },
    [appendLog, awardCampaignCredits]
  );

  const handleEmergencyGrant = useCallback(() => {
    if (campaignSaveRef.current.credits >= 150) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    alarmAudio.playTutorialStepChime(mutedRef.current, volumeRef.current);
    awardCampaignCredits(250, undefined, false);
    appendLog(
      stateRef.current.simTime,
      'INFO',
      'EMERGENCY OPERATING GRANT: +250 Cr issued to keep TWR-1 operational.'
    );
  }, [appendLog, awardCampaignCredits]);

  const handleRedeemPasskey = useCallback(
    (input: string): boolean => {
      if (input.trim() !== CAMPAIGN_PASSKEY) {
        alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
        return false;
      }
      alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
      alarmAudio.playTutorialStepChime(mutedRef.current, volumeRef.current);
      const allIds = CAMPAIGN_SHIFTS.map((s) => s.id);
      const alreadyUnlocked = campaignSaveRef.current.passkeyUnlocked;
      setCampaignSave((prev) => {
        const bonusStipend = prev.passkeyUnlocked ? 0 : 2500;
        const next: CampaignSaveData = {
          ...prev,
          passkeyUnlocked: true,
          credits: prev.credits + bonusStipend,
          lifetimeEarnings: prev.lifetimeEarnings + bonusStipend,
          completedShifts: allIds,
        };
        campaignSaveRef.current = next;
        return next;
      });
      appendLog(
        stateRef.current.simTime,
        'INFO',
        alreadyUnlocked
          ? 'MASTER OPERATOR PASSKEY VERIFIED: +15% payout perk active.'
          : 'MASTER OPERATOR PASSKEY ACCEPTED: +15% payout perk, +2500 Cr stipend, and all 10 shift badges unlocked.'
      );
      return true;
    },
    [appendLog]
  );

  const handleResetCampaignProgress = useCallback(() => {
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    clearCampaignCache();
    campaignSaveRef.current = DEFAULT_CAMPAIGN_SAVE;
    derivedLimitsRef.current = deriveReactorLimits(
      limitsRef.current,
      DEFAULT_CAMPAIGN_SAVE.upgrades
    );
    setCampaignSave(DEFAULT_CAMPAIGN_SAVE);
    appendLog(
      stateRef.current.simTime,
      'WARN',
      'CAREER CACHE RESET: Campaign progress, Credits, passkey status, and Reactor Upgrades restored to baseline.'
    );
  }, [appendLog]);

  const handleMasterAck = useCallback(() => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const active = evaluateAlarms(
      stateRef.current,
      interlocksRef.current,
      limitsRef.current,
      campaignSaveRef.current.upgrades
    );
    const nextAcked = { ...ackedAlarmsRef.current };
    let acknowledgedAny = false;
    (Object.keys(active) as (keyof AlarmStatus)[]).forEach((key) => {
      if (key !== 'scramActive' && active[key] !== 'ok' && !nextAcked[key]) {
        nextAcked[key] = true;
        acknowledgedAny = true;
      }
    });
    ackedAlarmsRef.current = nextAcked;
    setAckedAlarms(nextAcked);
    if (acknowledgedAny) {
      appendLog(
        stateRef.current.simTime,
        'INFO',
        'OPERATOR MASTER ACK: Non-SCRAM active alarms silenced.'
      );
    }
  }, [appendLog]);

  const handleToggleAlarmMute = useCallback((key: keyof AlarmStatus) => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    setMutedAlarms((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      mutedAlarmsRef.current = next;
      return next;
    });
  }, []);

  const handleToggleReactorAutoMode = () => {
    if (
      activeShiftRef.current !== null ||
      stateRef.current.coreFailed ||
      endingSequenceRef.current !== null
    ) {
      return;
    }
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    setReactorAutoMode((prev) => {
      const next = !prev;
      reactorAutoModeRef.current = next;
      if (next && prepForRefuelRef.current) {
        prepForRefuelRef.current = false;
        setPrepForRefuel(false);
      }
      appendLog(
        stateRef.current.simTime,
        'INFO',
        next
          ? 'TWR-1 REACTOR AUTO MODE ENGAGED (Auto-Pilot supervisory control active).'
          : 'TWR-1 REACTOR AUTO MODE DISENGAGED (Full Manual operator control).'
      );
      return next;
    });
  };

  const handleTriggerEndingSequence = (seq: Exclude<EndingSequence, null>) => {
    if (activeShiftRef.current !== null || stateRef.current.coreFailed) return;
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);

    reactorAutoModeRef.current = false;
    autoMatchGridRef.current = false;
    setReactorAutoMode(false);
    setAutoMatchGrid(false);

    const bypassed: SafetyInterlocks = {
      highFluxArmed: false,
      highTempArmed: false,
      overpressureArmed: false,
      lowFlowArmed: false,
    };
    interlocksRef.current = bypassed;
    setInterlocks(bypassed);

    if (stateRef.current.scramActive) {
      const clearedScram = {
        ...stateRef.current,
        scramActive: false,
        scramReason: null,
        scramTime: null,
      };
      stateRef.current = clearedScram;
      setReactorState(clearedScram);
    }

    const seqFaults: FaultState = {
      ...createEmptyFaults(),
      pumpTrip: seq === 'meltdown',
    };
    faultsRef.current = seqFaults;
    setFaults(seqFaults);

    endingSequenceRef.current = seq;
    setEndingSequence(seq);

    if (speedRef.current === 0) {
      setSimSpeed(1);
    }

    appendLog(
      stateRef.current.simTime,
      'CRIT',
      seq === 'meltdown'
        ? 'AUTOMATED ENDING INITIATED: MELTDOWN SEQUENCE - Safeties bypassed, cooling tripped, rods withdrawing.'
        : 'AUTOMATED ENDING INITIATED: PRESSURE BLOWOUT SEQUENCE - Relief sealed, heaters boosted, primary surging.'
    );
  };

  const handleCancelEndingSequence = () => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    endingSequenceRef.current = null;
    setEndingSequence(null);
    appendLog(
      stateRef.current.simTime,
      'WARN',
      'AUTOMATED ENDING SEQUENCE ABORTED BY OPERATOR.'
    );
  };

  const handleManualScram = () => {
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    if (stateRef.current.scramActive || stateRef.current.coreFailed) return;
    if (endingSequenceRef.current !== null) {
      endingSequenceRef.current = null;
      setEndingSequence(null);
    }
    const scrammedState: ReactorState = {
      ...stateRef.current,
      scramActive: true,
      scramReason: 'OPERATOR MANUAL SCRAM',
      scramTime: stateRef.current.simTime,
    };
    const nextControls: ControlInputs = {
      ...controlsRef.current,
      targetRodInsertion: 100,
    };
    stateRef.current = scrammedState;
    controlsRef.current = nextControls;
    setReactorState(scrammedState);
    setControls(nextControls);
    appendLog(
      scrammedState.simTime,
      'CRIT',
      'TWR-1 MANUAL SCRAM INITIATED BY OPERATOR. Rods driving to 100%.'
    );
  };

  const handleResetScram = () => {
    if (stateRef.current.coreFailed || !stateRef.current.scramActive) return;
    if (
      !areScramResetConditionsSafe(
        stateRef.current,
        interlocksRef.current,
        limitsRef.current,
        campaignSaveRef.current.upgrades
      )
    ) {
      return;
    }

    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    const heldRod = Math.round(stateRef.current.rodInsertion * 10) / 10;
    const clearedState: ReactorState = {
      ...stateRef.current,
      scramActive: false,
      scramReason: null,
      scramTime: null,
    };
    const nextControls: ControlInputs = {
      ...controlsRef.current,
      targetRodInsertion: heldRod,
    };
    stateRef.current = clearedState;
    controlsRef.current = nextControls;
    setReactorState(clearedState);
    setControls(nextControls);
    appendLog(
      clearedState.simTime,
      'INFO',
      `TWR-1 SCRAM LATCH RESET by operator (rods held at ${heldRod.toFixed(1)}%).`
    );
  };

  const handleChangeRodTarget = useCallback((val: number) => {
    if (
      stateRef.current.coreFailed ||
      stateRef.current.scramActive ||
      faultsRef.current.controlRodStuck ||
      refuelingActiveRef.current
    ) {
      return;
    }
    if (prepForRefuelRef.current) {
      prepForRefuelRef.current = false;
      setPrepForRefuel(false);
    }
    const clamped = Math.round(Math.max(0, Math.min(100, val)) * 100) / 100;
    if (clamped !== controlsRef.current.targetRodInsertion) {
      alarmAudio.playRodStepperTick(
        clamped < controlsRef.current.targetRodInsertion ? 'out' : 'in',
        mutedRef.current,
        volumeRef.current
      );
    }
    const next = { ...controlsRef.current, targetRodInsertion: clamped };
    controlsRef.current = next;
    setControls(next);
  }, []);

  const handleStepRodTarget = useCallback(
    (delta: number) => {
      handleChangeRodTarget(controlsRef.current.targetRodInsertion + delta);
    },
    [handleChangeRodTarget]
  );

  useEffect(() => {
    const moveTvFocus = (dir: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight') => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled)'
        )
      ).filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && el.offsetParent !== null;
      });
      if (candidates.length === 0) return;

      const current = document.activeElement as HTMLElement | null;
      if (!current || !candidates.includes(current)) {
        candidates[0].focus();
        return;
      }

      const curRect = current.getBoundingClientRect();
      const curX = curRect.left + curRect.width / 2;
      const curY = curRect.top + curRect.height / 2;

      let bestEl: HTMLElement | null = null;
      let bestScore = Infinity;

      candidates.forEach((el) => {
        if (el === current) return;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = cx - curX;
        const dy = cy - curY;

        let inDir = false;
        let primary = 0;
        let orthogonal = 0;

        if (dir === 'ArrowRight' && dx > 6) {
          inDir = true;
          primary = dx;
          orthogonal = Math.abs(dy);
        } else if (dir === 'ArrowLeft' && dx < -6) {
          inDir = true;
          primary = -dx;
          orthogonal = Math.abs(dy);
        } else if (dir === 'ArrowDown' && dy > 6) {
          inDir = true;
          primary = dy;
          orthogonal = Math.abs(dx);
        } else if (dir === 'ArrowUp' && dy < -6) {
          inDir = true;
          primary = -dy;
          orthogonal = Math.abs(dx);
        }

        if (!inDir) return;
        const score = primary + orthogonal * 2.2;
        if (score < bestScore) {
          bestScore = score;
          bestEl = el;
        }
      });

      if (bestEl) {
        (bestEl as HTMLElement).focus();
        (bestEl as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const inputType = (target as HTMLInputElement | null)?.type;
      const isTextField =
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (tag === 'INPUT' && inputType !== 'range');
      if (isTextField) return;

      if (
        activeLayout === 'tv' &&
        (e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight')
      ) {
        const isRangeHorizontal =
          tag === 'INPUT' &&
          inputType === 'range' &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight');
        if (!isRangeHorizontal) {
          e.preventDefault();
          moveTvFocus(e.key);
          return;
        }
      }

      if (splashOpen) return;

      if (e.code === 'Space') {
        if (tag === 'BUTTON') return;
        e.preventDefault();
        alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
        setSimSpeed((prev) => (prev === 0 ? lastNonZeroSpeedRef.current || 1 : 0));
      } else if (e.key === '[') {
        e.preventDefault();
        handleStepRodTarget(-0.1);
      } else if (e.key === ']') {
        e.preventDefault();
        handleStepRodTarget(0.1);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleMasterAck();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [splashOpen, activeLayout, handleStepRodTarget, handleMasterAck]);

  const handleChangePumpTarget = (val: number) => {
    if (stateRef.current.coreFailed) return;
    const clamped = Math.round(Math.max(0, Math.min(100, val)) * 10) / 10;
    const next = { ...controlsRef.current, targetPumpSpeed: clamped };
    controlsRef.current = next;
    setControls(next);
  };

  const handleStepPumpTarget = (delta: number) => {
    handleChangePumpTarget(controlsRef.current.targetPumpSpeed + delta);
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
  };

  const handleTogglePumpTrip = () => {
    if (stateRef.current.coreFailed) return;
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    const nextTrip = !faultsRef.current.pumpTrip;
    const nextFaults = { ...faultsRef.current, pumpTrip: nextTrip };
    faultsRef.current = nextFaults;
    setFaults(nextFaults);
    appendLog(
      stateRef.current.simTime,
      nextTrip ? 'WARN' : 'INFO',
      nextTrip
        ? 'TWR-1 Primary Coolant Pump TRIPPED (coasting down).'
        : 'TWR-1 Primary Coolant Pump restarted.'
    );
  };

  const handleChangeHeaterMode = (heaterMode: HeaterMode) => {
    if (stateRef.current.coreFailed) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const next = { ...controlsRef.current, heaterMode };
    controlsRef.current = next;
    setControls(next);
  };

  const handleChangeSprayMode = (sprayMode: SprayMode) => {
    if (stateRef.current.coreFailed) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const next = { ...controlsRef.current, sprayMode };
    controlsRef.current = next;
    setControls(next);
  };

  const handleStepPressureTrim = (delta: number) => {
    if (stateRef.current.coreFailed) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const nextOffset = Math.max(
      -25,
      Math.min(25, Math.round((controlsRef.current.pressureTrimOffset + delta) * 10) / 10)
    );
    const next = { ...controlsRef.current, pressureTrimOffset: nextOffset };
    controlsRef.current = next;
    setControls(next);
  };

  const handleChangeTurbineValve = (val: number) => {
    if (stateRef.current.coreFailed) return;
    if (autoMatchGridRef.current) {
      autoMatchGridRef.current = false;
      setAutoMatchGrid(false);
    }
    const clamped = Math.round(Math.max(0, Math.min(100, val)) * 10) / 10;
    const next = { ...controlsRef.current, turbineValve: clamped };
    controlsRef.current = next;
    setControls(next);
  };

  const handleStepTurbineValve = (delta: number) => {
    handleChangeTurbineValve(controlsRef.current.turbineValve + delta);
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
  };

  const handleToggleAutoMatchGrid = () => {
    if (stateRef.current.coreFailed) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    setAutoMatchGrid((prev) => {
      const next = !prev;
      autoMatchGridRef.current = next;
      appendLog(
        stateRef.current.simTime,
        'INFO',
        next
          ? 'TWR-1 Turbine Governor Auto-Match Grid ENABLED.'
          : 'TWR-1 Turbine Governor Auto-Match Grid DISABLED.'
      );
      return next;
    });
  };

  const handleToggleCondenserPump = () => {
    if (stateRef.current.coreFailed) return;
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    const nextPump = !controlsRef.current.condenserPump;
    const next = { ...controlsRef.current, condenserPump: nextPump };
    controlsRef.current = next;
    setControls(next);
    appendLog(
      stateRef.current.simTime,
      nextPump ? 'INFO' : 'WARN',
      nextPump
        ? 'TWR-1 Condenser cooling pump started.'
        : 'TWR-1 Condenser cooling pump stopped (turbine winding down).'
    );
  };

  const handleChangeGridDemand = (gridDemand: number) => {
    if (activeShiftRef.current !== null || stateRef.current.coreFailed) return;
    const next = { ...controlsRef.current, gridDemand };
    controlsRef.current = next;
    setControls(next);
  };

  const handleChangeGridLoadMode = (gridLoadMode: GridLoadMode) => {
    if (activeShiftRef.current !== null || stateRef.current.coreFailed) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const next = { ...controlsRef.current, gridLoadMode };
    controlsRef.current = next;
    setControls(next);
    appendLog(
      stateRef.current.simTime,
      'INFO',
      `TWR-1 Grid Demand Mode set to ${gridLoadMode.toUpperCase()}.`
    );
  };

  const handleToggleInterlock = (key: keyof SafetyInterlocks) => {
    if (stateRef.current.coreFailed) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const nextArmed = !interlocksRef.current[key];
    const nextInterlocks = { ...interlocksRef.current, [key]: nextArmed };
    interlocksRef.current = nextInterlocks;
    setInterlocks(nextInterlocks);

    const names: Record<keyof SafetyInterlocks, string> = {
      highFluxArmed: 'High Flux SCRAM Interlock',
      highTempArmed: 'High Core Temp SCRAM Interlock',
      overpressureArmed: 'Overpressure SCRAM Interlock',
      lowFlowArmed: 'Low Coolant Flow Trip',
    };

    appendLog(
      stateRef.current.simTime,
      nextArmed ? 'INFO' : 'WARN',
      nextArmed
        ? `INTERLOCK ARMED: ${names[key]}.`
        : `INTERLOCK BYPASSED: ${names[key]}.`
    );
  };

  const handleToggleAllSafeties = () => {
    if (stateRef.current.coreFailed) return;
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    const currentlyAllArmed = areAllSafetiesArmed(interlocksRef.current);
    const target = !currentlyAllArmed;
    const nextInterlocks: SafetyInterlocks = {
      highFluxArmed: target,
      highTempArmed: target,
      overpressureArmed: target,
      lowFlowArmed: target,
    };
    interlocksRef.current = nextInterlocks;
    setInterlocks(nextInterlocks);
    appendLog(
      stateRef.current.simTime,
      target ? 'INFO' : 'WARN',
      target
        ? 'ALL TWR-1 AUTO SAFETIES ARMED.'
        : 'ALL TWR-1 AUTO SAFETIES BYPASSED.'
    );
  };

  const handleToggleFault = (faultKey: keyof FaultState) => {
    if (activeShiftRef.current !== null || stateRef.current.coreFailed) return;
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    const active = !faultsRef.current[faultKey];
    const nextFaults = { ...faultsRef.current, [faultKey]: active };
    faultsRef.current = nextFaults;
    setFaults(nextFaults);

    const names: Record<keyof FaultState, string> = {
      pumpTrip: 'Primary Coolant Pump Trip',
      pumpCavitation: 'Primary Pump Seal / Cavitation Fault',
      steamLineLeak: 'Steam Generator Tube / Steam Leak',
      controlRodStuck: 'Control Rod Drive (CRD) Jam',
      condenserVacuumDegradation: 'Feedwater / Condenser Vacuum Degradation',
      pressurizerFault: 'Pressurizer Heater Failure / Stuck Pressure Relief',
      gridLoadRejection: 'Grid Tie / Load Rejection Transient',
      sensorDrift: 'Primary Sensor Instrumentation Drift',
    };

    appendLog(
      stateRef.current.simTime,
      active ? 'WARN' : 'INFO',
      active ? `FAULT INJECTED: ${names[faultKey]}.` : `FAULT CLEARED: ${names[faultKey]}.`
    );
  };

  const handleCompleteFaultRepair = (faultKey: keyof FaultState, usedAutoFix: boolean) => {
    const effectiveAutoFix = activeShiftRef.current !== null ? false : usedAutoFix;
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    alarmAudio.playTutorialStepChime(mutedRef.current, volumeRef.current);
    const nextFaults = { ...faultsRef.current, [faultKey]: false };
    faultsRef.current = nextFaults;
    setFaults(nextFaults);
    setRepairFaultKey(null);

    const names: Record<keyof FaultState, string> = {
      pumpTrip: 'Primary Coolant Pump Trip',
      pumpCavitation: 'Primary Pump Seal / Cavitation Fault',
      steamLineLeak: 'Steam Generator Tube / Steam Leak',
      controlRodStuck: 'Control Rod Drive (CRD) Jam',
      condenserVacuumDegradation: 'Feedwater / Condenser Vacuum Degradation',
      pressurizerFault: 'Pressurizer Heater Failure / Stuck Pressure Relief',
      gridLoadRejection: 'Grid Tie / Load Rejection Transient',
      sensorDrift: 'Primary Sensor Instrumentation Drift',
    };

    let repairCreditNote = '';
    if (
      activeShiftRef.current &&
      activeShiftRef.current.status === 'running' &&
      !stateRef.current.scramActive &&
      !stateRef.current.coreFailed
    ) {
      const shiftDef = getShiftById(activeShiftRef.current.shiftId);
      const bonus = awardCampaignCredits(shiftDef.faultRepairBonus);
      activeShiftRef.current = {
        ...activeShiftRef.current,
        faultsRepairedCount: activeShiftRef.current.faultsRepairedCount + 1,
        shiftCreditsEarned: activeShiftRef.current.shiftCreditsEarned + bonus,
      };
      setActiveShiftState({ ...activeShiftRef.current });
      repairCreditNote = ` (+${bonus} Cr fault response bonus)`;
    }

    appendLog(
      stateRef.current.simTime,
      'INFO',
      effectiveAutoFix
        ? `AUTO-FIX COMPLETED: ${names[faultKey]} cleared${repairCreditNote}.`
        : `REPAIR COMPLETED: ${names[faultKey]} cleared by operator${repairCreditNote}.`
    );
  };

  const handleClearAllFaults = () => {
    if (activeShiftRef.current !== null) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const cleared = createEmptyFaults();
    faultsRef.current = cleared;
    setFaults(cleared);
    setRepairFaultKey(null);
    appendLog(stateRef.current.simTime, 'INFO', 'All TWR-1 plant faults cleared.');
  };

  const handleToggleAmbientHum = () => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    setAmbientHumMuted((prev) => {
      const next = !prev;
      ambientHumMutedRef.current = next;
      return next;
    });
  };

  const handleChangeLimits = (next: ReactorLimitsConfig) => {
    if (activeShiftRef.current !== null) return;
    setLimits(next);
    limitsRef.current = next;
    derivedLimitsRef.current = deriveReactorLimits(next, campaignSaveRef.current.upgrades);
  };

  const handleResetLimits = () => {
    if (activeShiftRef.current !== null) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    handleChangeLimits(DEFAULT_REACTOR_LIMITS);
    appendLog(stateRef.current.simTime, 'INFO', 'TWR-1 reactor parameters & limits restored to defaults.');
  };

  const handleChangeMoeTolerance = (preset: MoeTolerancePreset) => {
    if (activeShiftRef.current !== null) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    setMoeTolerance(preset);
    moeToleranceRef.current = preset;
    moeTrackerRef.current.wasOut = false;
    moeTrackerRef.current.outDuration = 0;
    appendLog(
      stateRef.current.simTime,
      'INFO',
      `TWR-1 MOE Power Guideline set to ${formatMoeToleranceLabel(preset)}.`
    );
  };

  const handleTogglePrepForRefuel = () => {
    if (stateRef.current.coreFailed || refuelingActiveRef.current) return;
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const nextPrep = !prepForRefuelRef.current;
    prepForRefuelRef.current = nextPrep;
    setPrepForRefuel(nextPrep);
    if (nextPrep) {
      reactorAutoModeRef.current = false;
      autoMatchGridRef.current = false;
      setReactorAutoMode(false);
      setAutoMatchGrid(false);
      appendLog(
        stateRef.current.simTime,
        'INFO',
        'PREP FOR REFUEL ENGAGED: Inserting rods >= 60%, trimming power <= 15%, cooling loop < 180°C.'
      );
    } else {
      appendLog(
        stateRef.current.simTime,
        'INFO',
        'PREP FOR REFUEL CANCELLED: Manual operator control restored.'
      );
    }
  };

  const handleStartRefuel = () => {
    if (refuelingActiveRef.current) return;
    const readiness = checkRefuelReadiness(stateRef.current);
    if (!readiness.canRefuel || stateRef.current.coreFuel >= 99.95) return;

    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    refuelingActiveRef.current = true;
    prepForRefuelRef.current = false;
    reactorAutoModeRef.current = false;
    setPrepForRefuel(false);
    setReactorAutoMode(false);

    const lockedControls: ControlInputs = {
      ...controlsRef.current,
      targetRodInsertion: Math.max(controlsRef.current.targetRodInsertion, 85),
    };
    controlsRef.current = lockedControls;
    setControls(lockedControls);

    setRefuelStage('unlatch');
    setRefuelProgress(6);
    appendLog(
      stateRef.current.simTime,
      'INFO',
      'TWR-1 REFUELING [1/4]: Vessel head unlatched for core access.'
    );

    const startedAt = performance.now();
    const totalMs = 3600;
    let lastLoggedStage: RefuelStage = 'unlatch';

    if (refuelTimerRef.current !== null) {
      window.clearInterval(refuelTimerRef.current);
    }

    refuelTimerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setRefuelProgress(pct);

      let nextStage: RefuelStage = 'unlatch';
      if (pct >= 75) {
        nextStage = 'refill';
      } else if (pct >= 50) {
        nextStage = 'load';
      } else if (pct >= 25) {
        nextStage = 'extract';
      }

      if (nextStage !== lastLoggedStage) {
        lastLoggedStage = nextStage;
        setRefuelStage(nextStage);
        alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
        if (nextStage === 'extract') {
          appendLog(
            stateRef.current.simTime,
            'INFO',
            'TWR-1 REFUELING [2/4]: Spent fuel assemblies extracted.'
          );
        } else if (nextStage === 'load') {
          appendLog(
            stateRef.current.simTime,
            'INFO',
            'TWR-1 REFUELING [3/4]: Fresh UO2 core assemblies loaded.'
          );
        } else if (nextStage === 'refill') {
          appendLog(
            stateRef.current.simTime,
            'INFO',
            'TWR-1 REFUELING [4/4]: Vessel resealed and primary coolant refilled.'
          );
        }
      }

      if (elapsed >= totalMs) {
        if (refuelTimerRef.current !== null) {
          window.clearInterval(refuelTimerRef.current);
          refuelTimerRef.current = null;
        }
        refuelingActiveRef.current = false;
        setRefuelStage(null);
        setRefuelProgress(0);

        const refueledState: ReactorState = {
          ...stateRef.current,
          coreFuel: 100.0,
          xenonLevel: 0.0,
          iodineLevel: 0.0,
          pressurizerLevel: Math.max(24.0, stateRef.current.pressurizerLevel),
          sgLevel: Math.max(65.0, stateRef.current.sgLevel),
        };
        stateRef.current = refueledState;
        setReactorState(refueledState);
        awardCampaignCredits(0, undefined, false, 100.0);

        alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
        alarmAudio.playTutorialStepChime(mutedRef.current, volumeRef.current);
        appendLog(
          refueledState.simTime,
          'INFO',
          'TWR-1 REFUELING COMPLETE: Core Fuel restored to 100.0% and Xenon-135 poison cleared.'
        );
      }
    }, 80);
  };

  const handleSetSimSpeed = (spd: SimSpeed) => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    setSimSpeed(spd);
  };

  const handleOpenUtilities = (tab: UtilitiesTab = 'faults') => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const safeTab =
      activeShiftRef.current !== null && (tab === 'faults' || tab === 'endings')
        ? 'career'
        : tab;
    setDrawerTab(safeTab);
    setDrawerOpen(true);
  };

  const isCampaignMode = activeShiftState !== null;
  const activeFaultCount = Object.values(faults).filter(Boolean).length;
  const alarms = evaluateAlarms(reactorState, interlocks, limits, campaignSave.upgrades);
  const canResetScram = areScramResetConditionsSafe(
    reactorState,
    interlocks,
    limits,
    campaignSave.upgrades
  );

  const hasRedAlert =
    reactorState.coreFailed ||
    endingSequence !== null ||
    reactorState.scramActive ||
    alarms.highFlux === 'red' ||
    alarms.highTemp === 'red' ||
    alarms.overpressure === 'red' ||
    alarms.lowFlow === 'red' ||
    alarms.sgLowLevel === 'red';

  const warnPressRender =
    derivedLimits.pressureSafeMax +
    (derivedLimits.scramPressure - derivedLimits.pressureSafeMax) * 0.35;
  const rupturePressRender = derivedLimits.rupturePressure;
  const blowoutProgress =
    !reactorState.coreFailed &&
    (endingSequence === 'blowout' || reactorState.primaryPressure > warnPressRender)
      ? Math.max(
          endingSequence === 'blowout' ? 0.12 : 0,
          Math.min(
            1,
            (reactorState.primaryPressure - warnPressRender) /
              Math.max(10, rupturePressRender - warnPressRender)
          )
        )
      : 0;

  const isTouchLayout = activeLayout === 'mobile' || activeLayout === 'tablet';
  const isDesktopGrid = activeLayout === 'pc' || activeLayout === 'tv';

  const leftControlColumnNode = (
    <LeftControlColumn
      state={reactorState}
      controls={controls}
      faults={faults}
      derivedLimits={derivedLimits}
      reactorAutoMode={reactorAutoMode}
      onToggleReactorAutoMode={handleToggleReactorAutoMode}
      autoMatchGrid={autoMatchGrid}
      onToggleAutoMatchGrid={handleToggleAutoMatchGrid}
      onChangeRodTarget={handleChangeRodTarget}
      onStepRodTarget={handleStepRodTarget}
      onChangePumpTarget={handleChangePumpTarget}
      onStepPumpTarget={handleStepPumpTarget}
      onTogglePumpTrip={handleTogglePumpTrip}
      onChangeHeaterMode={handleChangeHeaterMode}
      onChangeSprayMode={handleChangeSprayMode}
      onStepPressureTrim={handleStepPressureTrim}
      onChangeTurbineValve={handleChangeTurbineValve}
      onStepTurbineValve={handleStepTurbineValve}
      onToggleCondenserPump={handleToggleCondenserPump}
      onChangeGridDemand={handleChangeGridDemand}
      onChangeGridLoadMode={handleChangeGridLoadMode}
      moeTolerance={moeTolerance}
      upgrades={campaignSave.upgrades}
      campaignActive={isCampaignMode}
      refuelingActive={refuelStage !== null}
      tutorialStep={tutorialOpen ? tutorialStep : null}
      deviceLayout={activeLayout}
    />
  );

  const rightSafetyPanelNode = (
    <RightSafetyPanel
      state={reactorState}
      interlocks={interlocks}
      faults={faults}
      derivedLimits={derivedLimits}
      logs={logs}
      onToggleInterlock={handleToggleInterlock}
      onToggleAllSafeties={handleToggleAllSafeties}
      onToggleGuardSound={() => alarmAudio.playRelayClick(muted, volume)}
      onOpenUtilities={handleOpenUtilities}
      onOpenFaultRepair={(fk) => {
        alarmAudio.playRelayClick(muted, volume);
        setRepairFaultKey(fk);
      }}
      campaignActive={isCampaignMode}
      tutorialStep={tutorialOpen ? tutorialStep : null}
      deviceLayout={activeLayout}
    />
  );

  return (
    <div
      className={`bg-[#070A0F] text-slate-100 flex flex-col relative overflow-x-hidden ${
        isDesktopGrid ? 'min-h-screen lg:h-screen lg:overflow-hidden' : 'min-h-screen'
      } ${activeLayout === 'mobile' ? 'pb-[68px]' : ''} ${
        isTouchLayout ? 'layout-touch' : ''
      } ${activeLayout === 'tv' ? 'layout-tv' : ''} ${
        blowoutShake
          ? 'animate-blowout-shake'
          : blowoutProgress >= 0.6 && !reactorState.coreFailed
          ? 'animate-stress-shake'
          : ''
      }`}
    >
      {hasRedAlert && (
        <>
          <div
            className="pointer-events-none fixed inset-0 z-30 animate-red-vignette"
            style={{
              boxShadow:
                blowoutProgress > 0.35 || reactorState.coreFailed
                  ? 'inset 0 0 140px 42px rgba(220, 38, 38, 0.85)'
                  : 'inset 0 0 110px 28px rgba(220, 38, 38, 0.72)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none fixed inset-0 z-10 animate-red-wash"
            aria-hidden="true"
          />
        </>
      )}

      <SteamPlumeCanvas intensity={blowoutProgress} />

      {shockwaveActive && (
        <div
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
          aria-hidden="true"
        >
          <div className="w-80 h-80 rounded-full border-amber-100/90 shadow-[0_0_80px_rgba(251,191,36,0.75)] animate-shockwave-ring" />
        </div>
      )}

      {blowoutFlash && (
        <div
          className="pointer-events-none fixed inset-0 z-50 bg-amber-50 animate-blowout-flash"
          aria-hidden="true"
        />
      )}

      <DebrisCanvas active={reactorState.coreFailed} />

      <TopAnnunciatorBar
        simTime={reactorState.simTime}
        simSpeed={simSpeed}
        onSetSimSpeed={handleSetSimSpeed}
        reactorAutoMode={reactorAutoMode}
        onToggleReactorAutoMode={handleToggleReactorAutoMode}
        endingSequence={endingSequence}
        onCancelEndingSequence={handleCancelEndingSequence}
        onManualScram={handleManualScram}
        onResetScram={handleResetScram}
        canResetScram={canResetScram}
        onResetFromFailure={() =>
          applyPreset(createDeadReactorPreset, 'Dead Reactor (Containment Restored)')
        }
        scramActive={reactorState.scramActive}
        scramReason={reactorState.scramReason}
        coreFailed={reactorState.coreFailed}
        failureReason={reactorState.failureReason}
        alarms={alarms}
        mutedAlarms={mutedAlarms}
        ackedAlarms={ackedAlarms}
        onToggleAlarmMute={handleToggleAlarmMute}
        onMasterAck={handleMasterAck}
        muted={muted}
        ambientHumMuted={ambientHumMuted}
        volume={volume}
        onToggleMute={() => {
          const nextMuted = !muted;
          setMuted(nextMuted);
          if (!nextMuted) {
            alarmAudio.unlock();
            alarmAudio.playRelayClick(false, volume);
          }
        }}
        onToggleAmbientHum={handleToggleAmbientHum}
        onChangeVolume={(v) => setVolume(v)}
        onToggleCoverSound={() => alarmAudio.playRelayClick(muted, volume)}
        activeFaultCount={activeFaultCount}
        derivedLimits={derivedLimits}
        tutorialOpen={tutorialOpen}
        highlightScram={tutorialOpen && tutorialStep === 6}
        onToggleTutorial={() => {
          alarmAudio.playRelayClick(muted, volume);
          setTutorialOpen((open) => {
            if (!open) setTutorialStep(1);
            return !open;
          });
        }}
        onOpenSplash={() => {
          alarmAudio.playRelayClick(muted, volume);
          setSplashOpen(true);
        }}
        onOpenUtilities={handleOpenUtilities}
        deviceLayout={activeLayout}
        layoutPreference={layoutPreference}
        onOpenLayoutSelector={() => handleOpenUtilities('presets')}
        campaignActive={activeShiftState !== null}
        credits={campaignSave.credits}
        telemetrySummary={{
          thermalPower: reactorState.thermalPower,
          coreOutletTemp: reactorState.coreOutletTemp + reactorState.sensorOutletTempOffset,
          primaryPressure: reactorState.primaryPressure + reactorState.sensorPressureOffset,
          electricalOutput: reactorState.electricalOutput,
        }}
      />

      {activeShiftState && (
        <CampaignHudCard
          shift={getShiftById(activeShiftState.shiftId)}
          shiftState={activeShiftState}
          campaignSave={campaignSave}
          electricalOutput={reactorState.electricalOutput}
          coreOutletTemp={reactorState.coreOutletTemp}
          primaryPressure={reactorState.primaryPressure}
          derivedLimits={derivedLimits}
          gridDemand={controls.gridDemand}
          moeTolerance={moeTolerance}
          coreFuel={reactorState.coreFuel}
          activeFaultCount={activeFaultCount}
          onRetryShift={() => handleSelectCampaignShift(activeShiftState.shiftId)}
          onStartNextShift={handleSelectCampaignShift}
          onOpenUpgrades={() => handleOpenUtilities('career')}
          onEmergencyGrant={handleEmergencyGrant}
          deviceLayout={activeLayout}
        />
      )}

      {activeLayout === 'mobile' && (
        <main className="flex-1 min-w-0 p-2 flex flex-col gap-2 relative z-20">
          {mobileTab === 'controls' && leftControlColumnNode}
          {mobileTab === 'gauges' && (
            <CenterTelemetryPanel
              state={reactorState}
              gridDemand={controls.gridDemand}
              moeTolerance={moeTolerance}
              moeUpgradeLevel={campaignSave.upgrades.moeGovernor}
              faults={faults}
              derivedLimits={derivedLimits}
              history={history}
              flowPhase={flowPhase}
              steamPhase={steamPhase}
              turbineAngle={turbineAngle}
              blowoutProgress={blowoutProgress}
              tutorialStep={tutorialOpen ? tutorialStep : null}
              prepForRefuel={prepForRefuel}
              refuelStage={refuelStage}
              onTogglePrepForRefuel={handleTogglePrepForRefuel}
              onStartRefuel={handleStartRefuel}
              onOpenRefuel={() => handleOpenUtilities(isCampaignMode ? 'career' : 'presets')}
              deviceLayout={activeLayout}
              sectionFilter="gauges"
            />
          )}
          {mobileTab === 'schematic' && (
            <CenterTelemetryPanel
              state={reactorState}
              gridDemand={controls.gridDemand}
              moeTolerance={moeTolerance}
              moeUpgradeLevel={campaignSave.upgrades.moeGovernor}
              faults={faults}
              derivedLimits={derivedLimits}
              history={history}
              flowPhase={flowPhase}
              steamPhase={steamPhase}
              turbineAngle={turbineAngle}
              blowoutProgress={blowoutProgress}
              tutorialStep={tutorialOpen ? tutorialStep : null}
              prepForRefuel={prepForRefuel}
              refuelStage={refuelStage}
              onTogglePrepForRefuel={handleTogglePrepForRefuel}
              onStartRefuel={handleStartRefuel}
              onOpenRefuel={() => handleOpenUtilities(isCampaignMode ? 'career' : 'presets')}
              deviceLayout={activeLayout}
              sectionFilter="schematic"
            />
          )}
          {mobileTab === 'safeties' && rightSafetyPanelNode}
        </main>
      )}

      {activeLayout === 'tablet' && (
        <main className="flex-1 min-w-0 p-2.5 grid grid-cols-1 md:grid-cols-[minmax(300px,43%)_minmax(0,1fr)] gap-2.5 items-start relative z-20">
          <div className="min-w-0 flex flex-col">{leftControlColumnNode}</div>

          <div className="min-w-0 flex flex-col gap-2.5">
            <CenterTelemetryPanel
              state={reactorState}
              gridDemand={controls.gridDemand}
              moeTolerance={moeTolerance}
              moeUpgradeLevel={campaignSave.upgrades.moeGovernor}
              faults={faults}
              derivedLimits={derivedLimits}
              history={history}
              flowPhase={flowPhase}
              steamPhase={steamPhase}
              turbineAngle={turbineAngle}
              blowoutProgress={blowoutProgress}
              tutorialStep={tutorialOpen ? tutorialStep : null}
              prepForRefuel={prepForRefuel}
              refuelStage={refuelStage}
              onTogglePrepForRefuel={handleTogglePrepForRefuel}
              onStartRefuel={handleStartRefuel}
              onOpenRefuel={() => handleOpenUtilities(isCampaignMode ? 'career' : 'presets')}
              deviceLayout={activeLayout}
              sectionFilter="gauges"
            />

            <div className="grid grid-cols-2 gap-1.5 bg-[#0B1017] border border-slate-800 p-1 rounded-[2px]">
              <button
                type="button"
                onClick={() => {
                  alarmAudio.playRelayClick(muted, volume);
                  setTabletRightTab('schematic');
                }}
                className={`min-h-[44px] px-3 text-xs font-mono font-bold uppercase rounded-[2px] border flex items-center justify-center gap-1.5 cursor-pointer ${
                  tabletRightTab === 'schematic'
                    ? 'bg-cyan-600/25 border-cyan-400 text-cyan-100'
                    : 'bg-[#080C12] border-slate-800 text-slate-300'
                }`}
              >
                <Activity className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="truncate">Schematic &amp; Trend</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  alarmAudio.playRelayClick(muted, volume);
                  setTabletRightTab('safeties');
                }}
                className={`min-h-[44px] px-3 text-xs font-mono font-bold uppercase rounded-[2px] border flex items-center justify-center gap-1.5 cursor-pointer ${
                  tabletRightTab === 'safeties'
                    ? 'bg-cyan-600/25 border-cyan-400 text-cyan-100'
                    : 'bg-[#080C12] border-slate-800 text-slate-300'
                }`}
              >
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">
                  Safeguards &amp; Faults{activeFaultCount > 0 ? ` (${activeFaultCount})` : ''}
                </span>
              </button>
            </div>

            {tabletRightTab === 'schematic' ? (
              <CenterTelemetryPanel
                state={reactorState}
                gridDemand={controls.gridDemand}
                moeTolerance={moeTolerance}
                moeUpgradeLevel={campaignSave.upgrades.moeGovernor}
                faults={faults}
                derivedLimits={derivedLimits}
                history={history}
                flowPhase={flowPhase}
                steamPhase={steamPhase}
                turbineAngle={turbineAngle}
                blowoutProgress={blowoutProgress}
                tutorialStep={tutorialOpen ? tutorialStep : null}
                prepForRefuel={prepForRefuel}
                refuelStage={refuelStage}
                onTogglePrepForRefuel={handleTogglePrepForRefuel}
                onStartRefuel={handleStartRefuel}
                onOpenRefuel={() => handleOpenUtilities(isCampaignMode ? 'career' : 'presets')}
                deviceLayout={activeLayout}
                sectionFilter="schematic"
              />
            ) : (
              rightSafetyPanelNode
            )}
          </div>
        </main>
      )}

      {isDesktopGrid && (
        <main
          className={`flex-1 min-h-0 min-w-0 grid items-stretch relative z-20 ${
            activeLayout === 'tv'
              ? 'p-3.5 gap-3.5 grid-cols-[minmax(330px,25%)_minmax(0,1fr)_minmax(320px,24%)]'
              : 'p-2.5 gap-2.5 grid-cols-1 lg:grid-cols-[minmax(265px,25%)_minmax(0,1fr)_minmax(260px,24%)]'
          }`}
        >
          <div className="min-h-0 min-w-0 flex flex-col">{leftControlColumnNode}</div>

          <div className="min-h-0 min-w-0 flex flex-col">
            <CenterTelemetryPanel
              state={reactorState}
              gridDemand={controls.gridDemand}
              moeTolerance={moeTolerance}
              moeUpgradeLevel={campaignSave.upgrades.moeGovernor}
              faults={faults}
              derivedLimits={derivedLimits}
              history={history}
              flowPhase={flowPhase}
              steamPhase={steamPhase}
              turbineAngle={turbineAngle}
              blowoutProgress={blowoutProgress}
              tutorialStep={tutorialOpen ? tutorialStep : null}
              prepForRefuel={prepForRefuel}
              refuelStage={refuelStage}
              onTogglePrepForRefuel={handleTogglePrepForRefuel}
              onStartRefuel={handleStartRefuel}
              onOpenRefuel={() => handleOpenUtilities(isCampaignMode ? 'career' : 'presets')}
              deviceLayout={activeLayout}
            />
          </div>

          <div className="min-h-0 min-w-0 flex flex-col">{rightSafetyPanelNode}</div>
        </main>
      )}

      {activeLayout === 'mobile' && (
        <nav
          aria-label="Mobile console sections"
          className="fixed bottom-0 inset-x-0 z-30 bg-[#0B1017]/95 border-t border-slate-700 backdrop-blur-sm grid grid-cols-4 gap-1 p-1"
        >
          <button
            type="button"
            onClick={() => {
              alarmAudio.playRelayClick(muted, volume);
              setMobileTab('controls');
            }}
            className={`min-h-[54px] px-1 py-1 rounded-[2px] border flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono font-semibold cursor-pointer min-w-0 ${
              mobileTab === 'controls'
                ? 'bg-cyan-600/25 border-cyan-400 text-cyan-100'
                : 'bg-[#080C12] border-transparent text-slate-300'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="truncate max-w-full leading-tight">Controls</span>
          </button>

          <button
            type="button"
            onClick={() => {
              alarmAudio.playRelayClick(muted, volume);
              setMobileTab('gauges');
            }}
            className={`min-h-[54px] px-1 py-1 rounded-[2px] border flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono font-semibold cursor-pointer min-w-0 ${
              mobileTab === 'gauges'
                ? 'bg-cyan-600/25 border-cyan-400 text-cyan-100'
                : 'bg-[#080C12] border-transparent text-slate-300'
            }`}
          >
            <Gauge className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate max-w-full leading-tight">Gauges</span>
          </button>

          <button
            type="button"
            onClick={() => {
              alarmAudio.playRelayClick(muted, volume);
              setMobileTab('schematic');
            }}
            className={`min-h-[54px] px-1 py-1 rounded-[2px] border flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono font-semibold cursor-pointer min-w-0 ${
              mobileTab === 'schematic'
                ? 'bg-cyan-600/25 border-cyan-400 text-cyan-100'
                : 'bg-[#080C12] border-transparent text-slate-300'
            }`}
          >
            <Activity className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="truncate max-w-full leading-tight">Schematic</span>
          </button>

          <button
            type="button"
            onClick={() => {
              alarmAudio.playRelayClick(muted, volume);
              setMobileTab('safeties');
            }}
            className={`min-h-[54px] px-1 py-1 rounded-[2px] border flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono font-semibold relative cursor-pointer min-w-0 ${
              mobileTab === 'safeties'
                ? 'bg-cyan-600/25 border-cyan-400 text-cyan-100'
                : 'bg-[#080C12] border-transparent text-slate-300'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="truncate max-w-full leading-tight">Safeguards</span>
            {activeFaultCount > 0 && (
              <span className="absolute top-1 right-1 px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold">
                {activeFaultCount}
              </span>
            )}
          </button>
        </nav>
      )}

      <StartupSplashScreen
        open={splashOpen}
        canDismiss={hasSelectedMode}
        initialModeTab={splashModeTab}
        campaignSave={campaignSave}
        activeShiftId={activeShiftState?.shiftId ?? null}
        onSelectMode={handleSelectLaunchMode}
        onSelectCampaignShift={handleSelectCampaignShift}
        onRedeemPasskey={handleRedeemPasskey}
        onOpenCareerUpgrades={() => handleOpenUtilities('career')}
        onDismiss={() => {
          alarmAudio.playRelayClick(muted, volume);
          setSplashOpen(false);
        }}
      />

      <ReactorEndingOverlay
        open={endingModalOpen}
        state={reactorState}
        onRestartDead={() =>
          applyPreset(createDeadReactorPreset, 'Dead Reactor (Containment Restored)')
        }
        onRestartNominal={handleResetToNominal}
        onDismissToConsole={() => {
          alarmAudio.playRelayClick(muted, volume);
          setEndingModalOpen(false);
        }}
      />

      <FaultRepairModal
        faultKey={repairFaultKey}
        campaignActive={isCampaignMode}
        onClose={() => setRepairFaultKey(null)}
        onCompleteRepair={handleCompleteFaultRepair}
        onPlayClick={() => alarmAudio.playRelayClick(muted, volume)}
        onPlayClunk={() => alarmAudio.playBreakerThud(muted, volume)}
      />

      <TutorialOverlay
        open={tutorialOpen}
        step={tutorialStep}
        state={reactorState}
        controls={controls}
        interlocks={interlocks}
        derivedLimits={derivedLimits}
        onStepChange={(s) => {
          alarmAudio.playRelayClick(muted, volume);
          setTutorialStep(s);
        }}
        onStepCompleteChime={() => alarmAudio.playTutorialStepChime(muted, volume)}
        onExit={() => {
          alarmAudio.playRelayClick(muted, volume);
          setTutorialOpen(false);
        }}
        onStartColdTutorial={() => {
          applyPreset(createDeadReactorPreset, 'Guided Cold Startup Tutorial (Dead Reactor)');
          setTutorialStep(1);
        }}
        deviceLayout={activeLayout}
      />

      <UtilitiesDrawer
        open={drawerOpen}
        isCampaignMode={isCampaignMode}
        activeTab={drawerTab}
        onSelectTab={(tab) => {
          if (isCampaignMode && (tab === 'faults' || tab === 'endings')) return;
          alarmAudio.playRelayClick(muted, volume);
          setDrawerTab(tab);
        }}
        onClose={() => {
          alarmAudio.playRelayClick(muted, volume);
          setDrawerOpen(false);
        }}
        state={reactorState}
        controls={controls}
        faults={faults}
        limits={limits}
        derivedLimits={derivedLimits}
        onChangeLimits={handleChangeLimits}
        onResetLimits={handleResetLimits}
        moeTolerance={moeTolerance}
        onChangeMoeTolerance={handleChangeMoeTolerance}
        refuelStage={refuelStage}
        refuelProgress={refuelProgress}
        prepForRefuel={prepForRefuel}
        onTogglePrepForRefuel={handleTogglePrepForRefuel}
        onStartRefuel={handleStartRefuel}
        ambientHumMuted={ambientHumMuted}
        onToggleAmbientHum={handleToggleAmbientHum}
        muted={muted}
        volume={volume}
        onToggleMute={() => {
          const nextMuted = !muted;
          setMuted(nextMuted);
          if (!nextMuted) {
            alarmAudio.unlock();
            alarmAudio.playRelayClick(false, volume);
          }
        }}
        onChangeVolume={(v) => setVolume(v)}
        endingSequence={endingSequence}
        onTriggerEndingSequence={handleTriggerEndingSequence}
        onCancelEndingSequence={handleCancelEndingSequence}
        onToggleFault={handleToggleFault}
        onClearAllFaults={handleClearAllFaults}
        logs={logs}
        onResetNominal={handleResetToNominal}
        onResetHotStandby={() =>
          applyPreset(createHotStandbyPreset, 'Low-Power Hot Synchronization (250 MWe)')
        }
        onResetDeadReactor={() =>
          applyPreset(createDeadReactorPreset, 'Dead Reactor (0% Power)')
        }
        deviceLayout={activeLayout}
        detectedLayout={detectedLayout}
        layoutPreference={layoutPreference}
        onChangeLayoutPreference={(pref) => {
          alarmAudio.playRelayClick(muted, volume);
          setLayoutPreference(pref);
        }}
        campaignSave={campaignSave}
        activeShiftState={activeShiftState}
        onBuyUpgrade={handleBuyUpgrade}
        onGrantTestCredits={handleGrantTestCredits}
        onEmergencyGrant={handleEmergencyGrant}
        onRedeemPasskey={handleRedeemPasskey}
        onResetCampaignProgress={handleResetCampaignProgress}
        onStartCampaignShift={handleSelectCampaignShift}
      />
    </div>
  );
}
