import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmStatus,
  ControlInputs,
  FaultState,
  HeaterMode,
  LogEntry,
  ReactorState,
  SafetyInterlocks,
  SimSpeed,
  SprayMode,
  TelemetryPoint,
  areAllSafetiesArmed,
  areScramResetConditionsSafe,
  createDeadReactorPreset,
  createHotStandbyPreset,
  createNominalPreset,
  evaluateAlarms,
  stepPWRPhysics,
} from './simulation/pwrPhysics';
import { TopAnnunciatorBar } from './components/TopAnnunciatorBar';
import { LeftControlColumn } from './components/LeftControlColumn';
import { CenterTelemetryPanel } from './components/CenterTelemetryPanel';
import { RightSafetyPanel } from './components/RightSafetyPanel';
import { UtilitiesDrawer, UtilitiesTab } from './components/UtilitiesDrawer';
import { TutorialOverlay, TutorialStepNumber } from './components/TutorialOverlay';
import { LaunchMode, StartupSplashScreen } from './components/StartupSplashScreen';
import { DebrisCanvas } from './components/DebrisCanvas';
import { alarmAudio } from './utils/alarmAudio';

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
  const [volume, setVolume] = useState<number>(0.65);
  const [autoMatchGrid, setAutoMatchGrid] = useState<boolean>(false);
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
  const speedRef = useRef<SimSpeed>(0);
  const lastNonZeroSpeedRef = useRef<SimSpeed>(1);
  const mutedRef = useRef<boolean>(false);
  const volumeRef = useRef<number>(0.65);
  const autoMatchGridRef = useRef<boolean>(false);
  const mutedAlarmsRef = useRef<Record<keyof AlarmStatus, boolean>>(createEmptyAlarmFlags());
  const ackedAlarmsRef = useRef<Record<keyof AlarmStatus, boolean>>(createEmptyAlarmFlags());
  const flowPhaseRef = useRef<number>(0);
  const steamPhaseRef = useRef<number>(0);
  const turbineAngleRef = useRef<number>(0);
  const lastSampleTimeRef = useRef<number>(0);
  const prevAlarmsRef = useRef<AlarmStatus>(
    evaluateAlarms(initial.state, initial.interlocks)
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
    volumeRef.current = volume;
    alarmAudio.setMasterOutput(mutedRef.current, volume);
  }, [volume]);

  useEffect(() => {
    autoMatchGridRef.current = autoMatchGrid;
  }, [autoMatchGrid]);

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
          if (autoMatchGridRef.current && !currentState.coreFailed) {
            const condenserEfficiency = currentControls.condenserPump ? 1.0 : 0.28;
            const condenserFactor = currentControls.condenserPump ? 1.0 : 0.42;
            const targetQTurbine = currentControls.gridDemand / (10.0 * condenserEfficiency);
            const denom = Math.max(
              0.05,
              (currentState.sgPressure / 68.0) * condenserFactor * 117.6470588
            );
            const targetValve = Math.max(0, Math.min(100, (targetQTurbine / denom) * 100));
            const maxStep = 14.0 * FIXED_DT;
            const deltaValve = Math.max(
              -maxStep,
              Math.min(maxStep, targetValve - currentControls.turbineValve)
            );
            const nextValve =
              Math.round(Math.max(0, Math.min(100, currentControls.turbineValve + deltaValve)) * 100) /
              100;
            if (nextValve !== currentControls.turbineValve) {
              currentControls = { ...currentControls, turbineValve: nextValve };
            }
          }

          const prevRod = currentState.rodInsertion;
          const result = stepPWRPhysics(
            currentState,
            currentControls,
            currentFaults,
            currentInterlocks,
            FIXED_DT
          );
          currentState = result.nextState;
          currentControls = result.nextControls;

          const flowVelocity = currentState.coreFailed
            ? 0
            : currentState.pumpSpeed < 1
            ? 0
            : Math.max(0.08, currentState.pumpSpeed / 100);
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
            alarmAudio.playExplosionBoom(mutedRef.current, volumeRef.current);
            setBlowoutFlash(true);
            setBlowoutShake(true);
            setTimeout(() => setBlowoutFlash(false), 760);
            setTimeout(() => setBlowoutShake(false), 950);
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
          setFlowPhase(flowPhaseRef.current);
          setSteamPhase(steamPhaseRef.current);
          setTurbineAngle(turbineAngleRef.current);

          alarmAudio.updateAmbientHum(
            currentState.turbineRpm / 1800,
            currentState.pumpSpeed / 100,
            mutedRef.current,
            volumeRef.current,
            true
          );

          const nextAlarms = evaluateAlarms(currentState, currentInterlocks);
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

          let hasAudibleRed = currentState.coreFailed && !mutedAlarmsRef.current.scramActive;
          let hasAudibleAmber = false;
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
              hasAudibleRed = true;
            }
            if (sev === 'amber' && !isTileSilenced) {
              hasAudibleAmber = true;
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

          if (hasAudibleRed) {
            alarmAudio.playAlarmPulse('red', mutedRef.current, volumeRef.current);
          } else if (hasAudibleAmber) {
            alarmAudio.playAlarmPulse('amber', mutedRef.current, volumeRef.current);
          }
        }
      } else {
        alarmAudio.updateAmbientHum(0, 0, mutedRef.current, volumeRef.current, false);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [appendLog]);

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
      prevAlarmsRef.current = evaluateAlarms(preset.state, preset.interlocks);

      const cleanFlags = createEmptyAlarmFlags();
      mutedAlarmsRef.current = cleanFlags;
      ackedAlarmsRef.current = cleanFlags;
      setMutedAlarms(cleanFlags);
      setAckedAlarms(cleanFlags);

      autoMatchGridRef.current = false;
      setAutoMatchGrid(false);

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

  const handleSelectLaunchMode = useCallback(
    (mode: LaunchMode) => {
      alarmAudio.unlock();
      setHasSelectedMode(true);
      setSplashOpen(false);
      if (mode === 'nominal') {
        setTutorialOpen(false);
        applyPreset(createNominalPreset, 'Nominal Operations (100% Power / 1000 MWe)');
      } else if (mode === 'cold') {
        setTutorialOpen(false);
        applyPreset(createDeadReactorPreset, 'Cold Shutdown (Dead Reactor)');
      } else {
        applyPreset(createDeadReactorPreset, 'Guided Cold Startup Tutorial');
        setTutorialStep(1);
        setTutorialOpen(true);
      }
    },
    [applyPreset]
  );

  const handleMasterAck = useCallback(() => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const active = evaluateAlarms(stateRef.current, interlocksRef.current);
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

  const handleManualScram = () => {
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    if (stateRef.current.scramActive || stateRef.current.coreFailed) return;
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
    if (!areScramResetConditionsSafe(stateRef.current, interlocksRef.current)) return;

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
      faultsRef.current.controlRodStuck
    ) {
      return;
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
    const onKeyDown = (e: KeyboardEvent) => {
      if (splashOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const inputType = (target as HTMLInputElement | null)?.type;
      const isTextField =
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (tag === 'INPUT' && inputType !== 'range');
      if (isTextField) return;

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
  }, [splashOpen, handleStepRodTarget, handleMasterAck]);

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
    if (stateRef.current.coreFailed) return;
    const next = { ...controlsRef.current, gridDemand };
    controlsRef.current = next;
    setControls(next);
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
    if (stateRef.current.coreFailed) return;
    alarmAudio.playBreakerThud(mutedRef.current, volumeRef.current);
    const active = !faultsRef.current[faultKey];
    const nextFaults = { ...faultsRef.current, [faultKey]: active };
    faultsRef.current = nextFaults;
    setFaults(nextFaults);

    const names: Record<keyof FaultState, string> = {
      pumpTrip: 'Primary Pump Trip',
      steamLineLeak: 'Steam Line Leak',
      controlRodStuck: 'Control Rod Stuck',
      sensorDrift: 'Sensor Drift',
    };

    appendLog(
      stateRef.current.simTime,
      active ? 'WARN' : 'INFO',
      active ? `FAULT INJECTED: ${names[faultKey]}.` : `FAULT CLEARED: ${names[faultKey]}.`
    );
  };

  const handleClearAllFaults = () => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    const cleared: FaultState = {
      pumpTrip: false,
      steamLineLeak: false,
      controlRodStuck: false,
      sensorDrift: false,
    };
    faultsRef.current = cleared;
    setFaults(cleared);
    appendLog(stateRef.current.simTime, 'INFO', 'All TWR-1 plant faults cleared.');
  };

  const handleSetSimSpeed = (spd: SimSpeed) => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    setSimSpeed(spd);
  };

  const handleOpenUtilities = (tab: UtilitiesTab = 'faults') => {
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const activeFaultCount = [
    faults.pumpTrip,
    faults.steamLineLeak,
    faults.controlRodStuck,
    faults.sensorDrift,
  ].filter(Boolean).length;

  const alarms = evaluateAlarms(reactorState, interlocks);
  const canResetScram = areScramResetConditionsSafe(reactorState, interlocks);

  const hasRedAlert =
    reactorState.coreFailed ||
    reactorState.scramActive ||
    alarms.highFlux === 'red' ||
    alarms.highTemp === 'red' ||
    alarms.overpressure === 'red' ||
    alarms.lowFlow === 'red' ||
    alarms.sgLowLevel === 'red';

  return (
    <div
      className={`min-h-screen lg:h-screen lg:overflow-hidden overflow-x-hidden bg-[#070A0F] text-slate-100 flex flex-col relative ${
        blowoutShake ? 'animate-blowout-shake' : ''
      }`}
    >
      {hasRedAlert && (
        <>
          <div
            className="pointer-events-none fixed inset-0 z-30 animate-red-vignette"
            style={{
              boxShadow: 'inset 0 0 110px 28px rgba(220, 38, 38, 0.72)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none fixed inset-0 z-10 animate-red-wash"
            aria-hidden="true"
          />
        </>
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
        onManualScram={handleManualScram}
        onResetScram={handleResetScram}
        canResetScram={canResetScram}
        onResetFromFailure={() =>
          applyPreset(createDeadReactorPreset, 'Cold Shutdown (Containment Restored)')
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
        onToggleCoverSound={() => alarmAudio.playRelayClick(muted, volume)}
        activeFaultCount={activeFaultCount}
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
      />

      <main className="flex-1 min-h-0 min-w-0 p-2.5 grid grid-cols-1 lg:grid-cols-[minmax(265px,25%)_minmax(0,1fr)_minmax(260px,24%)] gap-2.5 items-stretch relative z-20">
        <div className="min-h-0 min-w-0 flex flex-col">
          <LeftControlColumn
            state={reactorState}
            controls={controls}
            faults={faults}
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
            tutorialStep={tutorialOpen ? tutorialStep : null}
          />
        </div>

        <div className="min-h-0 min-w-0 flex flex-col">
          <CenterTelemetryPanel
            state={reactorState}
            gridDemand={controls.gridDemand}
            faults={faults}
            history={history}
            flowPhase={flowPhase}
            steamPhase={steamPhase}
            turbineAngle={turbineAngle}
            tutorialStep={tutorialOpen ? tutorialStep : null}
          />
        </div>

        <div className="min-h-0 min-w-0 flex flex-col">
          <RightSafetyPanel
            state={reactorState}
            interlocks={interlocks}
            faults={faults}
            logs={logs}
            onToggleInterlock={handleToggleInterlock}
            onToggleAllSafeties={handleToggleAllSafeties}
            onToggleGuardSound={() => alarmAudio.playRelayClick(muted, volume)}
            onOpenUtilities={handleOpenUtilities}
            tutorialStep={tutorialOpen ? tutorialStep : null}
          />
        </div>
      </main>

      <StartupSplashScreen
        open={splashOpen}
        canDismiss={hasSelectedMode}
        onSelectMode={handleSelectLaunchMode}
        onDismiss={() => {
          alarmAudio.playRelayClick(muted, volume);
          setSplashOpen(false);
        }}
      />

      <TutorialOverlay
        open={tutorialOpen}
        step={tutorialStep}
        state={reactorState}
        controls={controls}
        interlocks={interlocks}
        onStepChange={(s) => {
          alarmAudio.playRelayClick(muted, volume);
          setTutorialStep(s);
        }}
        onExit={() => {
          alarmAudio.playRelayClick(muted, volume);
          setTutorialOpen(false);
        }}
        onStartColdTutorial={() => {
          applyPreset(createDeadReactorPreset, 'Guided Cold Startup Tutorial');
          setTutorialStep(1);
        }}
      />

      <UtilitiesDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onSelectTab={(tab) => {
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
        onToggleFault={handleToggleFault}
        onClearAllFaults={handleClearAllFaults}
        logs={logs}
        onResetNominal={() => applyPreset(createNominalPreset, 'Nominal 100% Full Power')}
        onResetHotStandby={() =>
          applyPreset(createHotStandbyPreset, 'Low-Power Hot Synchronization (250 MWe)')
        }
        onResetColdShutdown={() =>
          applyPreset(createDeadReactorPreset, 'Cold Shutdown (Dead Reactor)')
        }
      />
    </div>
  );
}
