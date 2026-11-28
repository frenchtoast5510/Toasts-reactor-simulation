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
  createColdStartupPreset,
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
import { DebrisCanvas } from './components/DebrisCanvas';
import { alarmAudio } from './utils/alarmAudio';

const FIXED_DT = 1 / 60;

export default function App() {
  const initial = useMemo(() => createNominalPreset(), []);

  const [simSpeed, setSimSpeed] = useState<SimSpeed>(1);
  const [muted, setMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.65);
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
      message: 'TWR-1 initialized at Nominal 100% Full Power (1000 MWe).',
    },
  ]);

  const stateRef = useRef<ReactorState>(initial.state);
  const controlsRef = useRef<ControlInputs>(initial.controls);
  const faultsRef = useRef<FaultState>(initial.faults);
  const interlocksRef = useRef<SafetyInterlocks>(initial.interlocks);
  const speedRef = useRef<SimSpeed>(1);
  const mutedRef = useRef<boolean>(false);
  const volumeRef = useRef<number>(0.65);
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
            FIXED_DT
          );
          currentState = result.nextState;
          currentControls = result.nextControls;

          const flowVelocity = currentState.coreFailed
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

          let hasRed = currentState.coreFailed;
          let hasAmber = false;

          (Object.keys(nextAlarms) as (keyof AlarmStatus)[]).forEach((key) => {
            const sev = nextAlarms[key];
            if (sev === 'red') hasRed = true;
            if (sev === 'amber') hasAmber = true;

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

          prevAlarmsRef.current = nextAlarms;

          if (hasRed) {
            alarmAudio.playAlarmPulse('red', mutedRef.current, volumeRef.current);
          } else if (hasAmber) {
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

  const applyPreset = (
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
    appendLog(0, 'INFO', `TWR-1 reset to ${label}.`);
  };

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

  const handleChangeRodTarget = (val: number) => {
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
  };

  const handleStepRodTarget = (delta: number) => {
    handleChangeRodTarget(controlsRef.current.targetRodInsertion + delta);
  };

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
    const clamped = Math.round(Math.max(0, Math.min(100, val)) * 10) / 10;
    const next = { ...controlsRef.current, turbineValve: clamped };
    controlsRef.current = next;
    setControls(next);
  };

  const handleStepTurbineValve = (delta: number) => {
    handleChangeTurbineValve(controlsRef.current.turbineValve + delta);
    alarmAudio.playRelayClick(mutedRef.current, volumeRef.current);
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
      className={`min-h-screen lg:h-screen lg:overflow-hidden bg-[#070A0F] text-slate-100 flex flex-col relative ${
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
        onResetFromFailure={() =>
          applyPreset(createColdStartupPreset, 'Cold Startup (Containment Restored)')
        }
        scramActive={reactorState.scramActive}
        scramReason={reactorState.scramReason}
        coreFailed={reactorState.coreFailed}
        failureReason={reactorState.failureReason}
        alarms={alarms}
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
        highlightScram={tutorialOpen && tutorialStep === 5}
        onToggleTutorial={() => {
          alarmAudio.playRelayClick(muted, volume);
          setTutorialOpen((open) => {
            if (!open) setTutorialStep(1);
            return !open;
          });
        }}
        onOpenUtilities={handleOpenUtilities}
      />

      <main className="flex-1 min-h-0 p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch relative z-20">
        <div className="lg:col-span-3 min-h-0 flex flex-col">
          <LeftControlColumn
            state={reactorState}
            controls={controls}
            faults={faults}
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

        <div className="lg:col-span-6 min-h-0 flex flex-col">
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

        <div className="lg:col-span-3 min-h-0 flex flex-col">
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
        onStartTrainingScenario={() => {
          applyPreset(() => {
            const p = createHotStandbyPreset();
            return {
              ...p,
              controls: { ...p.controls, gridDemand: 1000 },
            };
          }, 'Guided Training Ramp (25% -> 100% Power)');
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
        onResetColdStartup={() => applyPreset(createColdStartupPreset, 'Cold Startup')}
      />
    </div>
  );
}
