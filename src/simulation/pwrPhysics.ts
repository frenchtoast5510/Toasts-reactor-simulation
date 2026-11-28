export type SimSpeed = 0 | 0.25 | 0.5 | 1 | 2;
export type HeaterMode = 'off' | 'auto' | 'boost';
export type SprayMode = 'off' | 'auto' | 'open';
export type TrendDirection = 'up' | 'down' | 'steady';

export interface FaultState {
  pumpTrip: boolean;
  steamLineLeak: boolean;
  controlRodStuck: boolean;
  sensorDrift: boolean;
}

export interface SafetyInterlocks {
  highFluxArmed: boolean;
  highTempArmed: boolean;
  overpressureArmed: boolean;
  lowFlowArmed: boolean;
}

export interface ControlInputs {
  targetRodInsertion: number;
  targetPumpSpeed: number;
  turbineValve: number;
  condenserPump: boolean;
  heaterMode: HeaterMode;
  sprayMode: SprayMode;
  pressureTrimOffset: number;
  gridDemand: number;
}

export interface ReactorState {
  simTime: number;
  fissionPower: number;
  decayHeat: number;
  thermalPower: number;
  precursor: number;
  reactivity: number;
  rodInsertion: number;
  coreInletTemp: number;
  coreOutletTemp: number;
  coreAvgTemp: number;
  primaryPressure: number;
  pressurizerLevel: number;
  pumpSpeed: number;
  sgPressure: number;
  sgLevel: number;
  turbineValveActual: number;
  steamFlowPct: number;
  turbineRpm: number;
  electricalOutput: number;
  xenonLevel: number;
  iodineLevel: number;
  subcoolingMargin: number;
  powerTrend: TrendDirection;
  tempTrend: TrendDirection;
  pressureTrend: TrendDirection;
  scramActive: boolean;
  scramReason: string | null;
  scramTime: number | null;
  coreFailed: boolean;
  failureReason: string | null;
  failureTime: number | null;
  sensorOutletTempOffset: number;
  sensorPressureOffset: number;
}

export interface TelemetryPoint {
  t: number;
  power: number;
  outletTemp: number;
  pressure: number;
  electricalOutput: number;
}

export type AlarmSeverity = 'ok' | 'amber' | 'red';

export interface AlarmStatus {
  highFlux: AlarmSeverity;
  highTemp: AlarmSeverity;
  overpressure: AlarmSeverity;
  lowFlow: AlarmSeverity;
  sgLowLevel: AlarmSeverity;
  safetyBypass: AlarmSeverity;
  scramActive: AlarmSeverity;
}

export interface LogEntry {
  id: number;
  simTime: number;
  severity: 'INFO' | 'WARN' | 'CRIT';
  message: string;
}

export const SCRAM_THRESHOLDS = {
  THERMAL_POWER: 118,
  CORE_OUTLET_TEMP: 345,
  PRIMARY_PRESSURE: 175,
  LOW_FLOW_SPEED: 15,
  LOW_FLOW_MIN_POWER: 25,
} as const;

export const FAILURE_THRESHOLDS = {
  CORE_MELTDOWN_TEMP: 420,
  CONTAINMENT_RUPTURE_PRESSURE: 215,
} as const;

export function createDefaultInterlocks(): SafetyInterlocks {
  return {
    highFluxArmed: true,
    highTempArmed: true,
    overpressureArmed: true,
    lowFlowArmed: true,
  };
}

export function areAllSafetiesArmed(interlocks: SafetyInterlocks): boolean {
  return (
    interlocks.highFluxArmed &&
    interlocks.highTempArmed &&
    interlocks.overpressureArmed &&
    interlocks.lowFlowArmed
  );
}

export function saturationTempC(pressureBar: number): number {
  const p = Math.max(0.5, pressureBar);
  if (p <= 1) {
    return 100 * Math.pow(p, 0.25);
  }
  return 100 + 183.5 * Math.pow((p - 1) / 67, 0.36);
}

export function areScramResetConditionsSafe(
  state: ReactorState,
  interlocks: SafetyInterlocks
): boolean {
  if (state.coreFailed) return false;
  if (interlocks.highFluxArmed && state.thermalPower > SCRAM_THRESHOLDS.THERMAL_POWER - 2) {
    return false;
  }
  if (interlocks.highTempArmed && state.coreOutletTemp > SCRAM_THRESHOLDS.CORE_OUTLET_TEMP - 3) {
    return false;
  }
  if (interlocks.overpressureArmed && state.primaryPressure > SCRAM_THRESHOLDS.PRIMARY_PRESSURE - 3) {
    return false;
  }
  if (
    interlocks.lowFlowArmed &&
    state.pumpSpeed < SCRAM_THRESHOLDS.LOW_FLOW_SPEED &&
    state.thermalPower > SCRAM_THRESHOLDS.LOW_FLOW_MIN_POWER
  ) {
    return false;
  }
  return true;
}

export function createNominalPreset(): {
  state: ReactorState;
  controls: ControlInputs;
  faults: FaultState;
  interlocks: SafetyInterlocks;
} {
  return {
    state: {
      simTime: 0,
      fissionPower: 94.5,
      decayHeat: 5.5,
      thermalPower: 100.0,
      precursor: 94.5,
      reactivity: 0,
      rodInsertion: 32.0,
      coreInletTemp: 290.0,
      coreOutletTemp: 325.0,
      coreAvgTemp: 307.5,
      primaryPressure: 155.0,
      pressurizerLevel: 60.0,
      pumpSpeed: 100.0,
      sgPressure: 68.0,
      sgLevel: 65.0,
      turbineValveActual: 85.0,
      steamFlowPct: 100.0,
      turbineRpm: 1800,
      electricalOutput: 1000.0,
      xenonLevel: 35.0,
      iodineLevel: 35.0,
      subcoolingMargin: saturationTempC(155.0) - 325.0,
      powerTrend: 'steady',
      tempTrend: 'steady',
      pressureTrend: 'steady',
      scramActive: false,
      scramReason: null,
      scramTime: null,
      coreFailed: false,
      failureReason: null,
      failureTime: null,
      sensorOutletTempOffset: 0,
      sensorPressureOffset: 0,
    },
    controls: {
      targetRodInsertion: 32.0,
      targetPumpSpeed: 100.0,
      turbineValve: 85.0,
      condenserPump: true,
      heaterMode: 'auto',
      sprayMode: 'auto',
      pressureTrimOffset: 0,
      gridDemand: 1000,
    },
    faults: {
      pumpTrip: false,
      steamLineLeak: false,
      controlRodStuck: false,
      sensorDrift: false,
    },
    interlocks: createDefaultInterlocks(),
  };
}

export function createHotStandbyPreset(): {
  state: ReactorState;
  controls: ControlInputs;
  faults: FaultState;
  interlocks: SafetyInterlocks;
} {
  return {
    state: {
      simTime: 0,
      fissionPower: 22.0,
      decayHeat: 3.0,
      thermalPower: 25.0,
      precursor: 22.0,
      reactivity: 0,
      rodInsertion: 51.0,
      coreInletTemp: 282.0,
      coreOutletTemp: 291.0,
      coreAvgTemp: 286.5,
      primaryPressure: 154.0,
      pressurizerLevel: 57.0,
      pumpSpeed: 80.0,
      sgPressure: 66.0,
      sgLevel: 65.0,
      turbineValveActual: 22.0,
      steamFlowPct: 25.0,
      turbineRpm: 1790,
      electricalOutput: 250.0,
      xenonLevel: 18.0,
      iodineLevel: 18.0,
      subcoolingMargin: saturationTempC(154.0) - 291.0,
      powerTrend: 'steady',
      tempTrend: 'steady',
      pressureTrend: 'steady',
      scramActive: false,
      scramReason: null,
      scramTime: null,
      coreFailed: false,
      failureReason: null,
      failureTime: null,
      sensorOutletTempOffset: 0,
      sensorPressureOffset: 0,
    },
    controls: {
      targetRodInsertion: 51.0,
      targetPumpSpeed: 80.0,
      turbineValve: 22.0,
      condenserPump: true,
      heaterMode: 'auto',
      sprayMode: 'auto',
      pressureTrimOffset: 0,
      gridDemand: 250,
    },
    faults: {
      pumpTrip: false,
      steamLineLeak: false,
      controlRodStuck: false,
      sensorDrift: false,
    },
    interlocks: createDefaultInterlocks(),
  };
}

export function createDeadReactorPreset(): {
  state: ReactorState;
  controls: ControlInputs;
  faults: FaultState;
  interlocks: SafetyInterlocks;
} {
  return {
    state: {
      simTime: 0,
      fissionPower: 0.0,
      decayHeat: 0.0,
      thermalPower: 0.0,
      precursor: 0.0,
      reactivity: -3262.5,
      rodInsertion: 100.0,
      coreInletTemp: 30.0,
      coreOutletTemp: 30.0,
      coreAvgTemp: 30.0,
      primaryPressure: 1.0,
      pressurizerLevel: 24.0,
      pumpSpeed: 0.0,
      sgPressure: 1.0,
      sgLevel: 76.0,
      turbineValveActual: 0.0,
      steamFlowPct: 0.0,
      turbineRpm: 0,
      electricalOutput: 0.0,
      xenonLevel: 0.0,
      iodineLevel: 0.0,
      subcoolingMargin: saturationTempC(1.0) - 30.0,
      powerTrend: 'steady',
      tempTrend: 'steady',
      pressureTrend: 'steady',
      scramActive: false,
      scramReason: null,
      scramTime: null,
      coreFailed: false,
      failureReason: null,
      failureTime: null,
      sensorOutletTempOffset: 0,
      sensorPressureOffset: 0,
    },
    controls: {
      targetRodInsertion: 100.0,
      targetPumpSpeed: 0.0,
      turbineValve: 0.0,
      condenserPump: false,
      heaterMode: 'off',
      sprayMode: 'auto',
      pressureTrimOffset: 0,
      gridDemand: 600,
    },
    faults: {
      pumpTrip: false,
      steamLineLeak: false,
      controlRodStuck: false,
      sensorDrift: false,
    },
    interlocks: createDefaultInterlocks(),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function classifyTrend(ratePerSec: number, threshold: number): TrendDirection {
  if (ratePerSec > threshold) return 'up';
  if (ratePerSec < -threshold) return 'down';
  return 'steady';
}

export interface StepResult {
  nextState: ReactorState;
  nextControls: ControlInputs;
  triggeredScramReason: string | null;
  triggeredFailureReason: string | null;
}

export function stepPWRPhysics(
  prev: ReactorState,
  controls: ControlInputs,
  faults: FaultState,
  interlocks: SafetyInterlocks,
  dt: number
): StepResult {
  const simTime = prev.simTime + dt;

  if (prev.coreFailed) {
    const coastPump = Math.max(0, prev.pumpSpeed - 18.0 * dt);
    const coastRpm = Math.max(0, prev.turbineRpm - 260.0 * dt);
    return {
      nextState: {
        ...prev,
        simTime,
        fissionPower: 0,
        thermalPower: prev.decayHeat,
        pumpSpeed: coastPump,
        turbineRpm: coastRpm,
        steamFlowPct: 0,
        electricalOutput: 0,
        powerTrend: 'steady',
        tempTrend: 'steady',
        pressureTrend: 'steady',
      },
      nextControls: controls,
      triggeredScramReason: null,
      triggeredFailureReason: null,
    };
  }

  let nextControls = controls;
  let scramActive = prev.scramActive;
  let scramReason = prev.scramReason;
  let scramTime = prev.scramTime;
  let triggeredScramReason: string | null = null;
  let coreFailed = false;
  let failureReason: string | null = null;
  let failureTime: number | null = null;
  let triggeredFailureReason: string | null = null;

  let rodInsertion = prev.rodInsertion;
  if (scramActive) {
    const scramDropRate = 48.0;
    rodInsertion = Math.min(100, rodInsertion + scramDropRate * dt);
  } else if (!faults.controlRodStuck) {
    const rodSpeed = 6.0;
    const diff = controls.targetRodInsertion - rodInsertion;
    const step = clamp(diff, -rodSpeed * dt, rodSpeed * dt);
    rodInsertion = clamp(rodInsertion + step, 0, 100);
  }

  const targetPump = faults.pumpTrip ? 0 : controls.targetPumpSpeed;
  const pumpAccelRate = faults.pumpTrip ? 9.5 : 18.0;
  const pumpDiff = targetPump - prev.pumpSpeed;
  const pumpSpeed = clamp(
    prev.pumpSpeed + clamp(pumpDiff, -pumpAccelRate * dt, pumpAccelRate * dt),
    0,
    100
  );

  const valveRate = 20.0;
  const valveDiff = controls.turbineValve - prev.turbineValveActual;
  const turbineValveActual = clamp(
    prev.turbineValveActual + clamp(valveDiff, -valveRate * dt, valveRate * dt),
    0,
    100
  );

  const baseRodReactivity = (42.7 - rodInsertion) * 125;
  const moderatorFeedback = -15 * (prev.coreAvgTemp - 290);
  const dopplerFeedback = -3.5 * prev.thermalPower;
  const xenonFeedback = -20.7142857 * prev.xenonLevel;
  const reactivity = clamp(
    baseRodReactivity + moderatorFeedback + dopplerFeedback + xenonFeedback,
    -10000,
    3200
  );

  const beta = 650;
  const rhoDollar = clamp(reactivity / beta, -16, 0.82);
  const tauPrompt = 0.42;
  const lambdaDelay = 0.085;
  const neutronSource = rodInsertion > 97 && reactivity < -2400 ? 0 : 0.015;

  const dFissionDt =
    ((rhoDollar - 1) / tauPrompt) * prev.fissionPower +
    (1 / tauPrompt) * prev.precursor +
    neutronSource;
  const dPrecursorDt = lambdaDelay * (prev.fissionPower - prev.precursor);

  const fissionPower = clamp(prev.fissionPower + dFissionDt * dt, 0, 148);
  const precursor = clamp(prev.precursor + dPrecursorDt * dt, 0, 148);

  const decayTarget = 0.055 * prev.thermalPower;
  const decayTau = 36.0;
  const decayHeat = clamp(
    prev.decayHeat + ((decayTarget - prev.decayHeat) / decayTau) * dt,
    0,
    12
  );

  const thermalPower = clamp(fissionPower + decayHeat, 0, 150);

  const dIodineDt = 0.006 * (thermalPower * 0.35 - prev.iodineLevel);
  const iodineLevel = clamp(prev.iodineLevel + dIodineDt * dt, 0, 100);

  const burnoutRate = 0.005 + 0.0000625 * thermalPower;
  const dXenonDt = 0.01125 * iodineLevel - burnoutRate * prev.xenonLevel;
  const xenonLevel = clamp(prev.xenonLevel + dXenonDt * dt, 0, 100);

  const flowFraction = Math.max(0.08, pumpSpeed / 100);
  const sgSatTemp = saturationTempC(prev.sgPressure);

  const sgTempDelta = Math.max(0, prev.coreAvgTemp - sgSatTemp);
  const sgLevelFactor = Math.pow(clamp(prev.sgLevel, 5, 100) / 65, 0.4);
  const uSG = (100 / 24.0) * Math.pow(flowFraction, 0.55) * sgLevelFactor;
  const qSG = uSG * sgTempDelta;

  const pumpHeat = 0.8 * (pumpSpeed / 100);
  const ambientLoss = 0.8 * ((prev.coreAvgTemp - 30) / 277.5);

  const primaryThermalInertia = 24.0;
  const dTAvgDt = (thermalPower + pumpHeat - qSG - ambientLoss) / primaryThermalInertia;
  const coreAvgTemp = clamp(prev.coreAvgTemp + dTAvgDt * dt, 30, 600);

  const deltaTTarget = (35.0 * (thermalPower / 100)) / Math.pow(flowFraction, 0.72);
  const targetInlet = clamp(coreAvgTemp - deltaTTarget / 2, 30, 520);
  const targetOutlet = clamp(coreAvgTemp + deltaTTarget / 2, 30, 650);

  const dInletDt = (targetInlet - prev.coreInletTemp) / 6.0;
  const dOutletDt = (targetOutlet - prev.coreOutletTemp) / 4.5;
  const coreInletTemp = prev.coreInletTemp + dInletDt * dt;
  const coreOutletTemp = prev.coreOutletTemp + dOutletDt * dt;

  const condenserFactor = controls.condenserPump ? 1.0 : 0.42;
  const qTurbine =
    (turbineValveActual / 100) *
    (prev.sgPressure / 68.0) *
    condenserFactor *
    117.6470588;
  const qLeak = faults.steamLineLeak ? 28.0 * (prev.sgPressure / 68.0) : 0;

  const dSgPressureDt = (qSG - qTurbine - qLeak) * 0.11;
  const sgPressure = clamp(prev.sgPressure + dSgPressureDt * dt, 1.0, 98.0);

  const feedwaterSupply = clamp((65.0 - prev.sgLevel) * 0.22 + qTurbine * 0.015, 0, 2.2);
  const steamBoilOff = (qTurbine + qLeak * 1.35) * 0.015;
  const sgLevel = clamp(prev.sgLevel + (feedwaterSupply - steamBoilOff) * dt, 0, 100);

  const steamFlowPct = clamp(qTurbine, 0, 150);

  const condenserEfficiency = controls.condenserPump ? 1.0 : 0.28;
  const rawMWe = qTurbine * 10.0 * condenserEfficiency;
  const electricalOutput = clamp(
    prev.electricalOutput + ((rawMWe - prev.electricalOutput) / 1.5) * dt,
    0,
    1350
  );

  const targetRpm =
    turbineValveActual > 1 && sgPressure > 10 && controls.condenserPump
      ? clamp(1650 + (qTurbine / 100) * 150, 0, 1950)
      : turbineValveActual > 1 && sgPressure > 10
      ? clamp(900 + (qTurbine / 100) * 150, 0, 1200)
      : 0;
  const rpmTau = targetRpm > prev.turbineRpm ? 3.5 : 8.5;
  const turbineRpm =
    targetRpm === 0 && prev.turbineRpm < 6
      ? 0
      : clamp(prev.turbineRpm + ((targetRpm - prev.turbineRpm) / rpmTau) * dt, 0, 1950);

  const thermalExpansionPressure =
    1.0 + Math.max(0, coreAvgTemp - 30.0) * (154.0 / 277.5);
  const targetPzrLevel = clamp(
    24.0 + (coreAvgTemp - 30.0) * (36.0 / 277.5),
    15,
    92
  );
  const pressurizerLevel = clamp(
    prev.pressurizerLevel + ((targetPzrLevel - prev.pressurizerLevel) / 7.5) * dt,
    5,
    98
  );

  const baseAutoTarget =
    coreAvgTemp > 190 ? 155.0 : Math.max(35.0, thermalExpansionPressure);
  const autoTargetPressure = clamp(baseAutoTarget + controls.pressureTrimOffset, 25, 210);
  let pressureTrimRate = 0;

  if (controls.heaterMode === 'boost') {
    pressureTrimRate += 2.3;
  } else if (
    controls.heaterMode === 'auto' &&
    prev.primaryPressure < autoTargetPressure - 1.2
  ) {
    pressureTrimRate += clamp((autoTargetPressure - prev.primaryPressure) * 0.35, 0, 1.6);
  }

  if (controls.sprayMode === 'open') {
    pressureTrimRate -= 2.4;
  } else if (
    controls.sprayMode === 'auto' &&
    prev.primaryPressure > autoTargetPressure + 1.2
  ) {
    pressureTrimRate -= clamp((prev.primaryPressure - autoTargetPressure) * 0.38, 0, 1.5);
  }

  const thermalPull = (thermalExpansionPressure - prev.primaryPressure) * 0.055;
  const reliefBleed = prev.primaryPressure > 228 ? (prev.primaryPressure - 228) * 1.2 : 0;
  const dPressureDt = thermalPull + pressureTrimRate - reliefBleed;

  const primaryPressure = clamp(prev.primaryPressure + dPressureDt * dt, 1.0, 250.0);

  const subcoolingMargin = saturationTempC(primaryPressure) - coreOutletTemp;

  let sensorOutletTempOffset = prev.sensorOutletTempOffset;
  let sensorPressureOffset = prev.sensorPressureOffset;
  if (faults.sensorDrift) {
    sensorOutletTempOffset = clamp(sensorOutletTempOffset + 1.2 * dt, 0, 28);
    sensorPressureOffset = clamp(sensorPressureOffset - 0.9 * dt, -22, 0);
  } else {
    sensorOutletTempOffset = prev.sensorOutletTempOffset * Math.max(0, 1 - 4 * dt);
    sensorPressureOffset = prev.sensorPressureOffset * Math.max(0, 1 - 4 * dt);
  }

  if (!scramActive) {
    if (interlocks.highFluxArmed && thermalPower > SCRAM_THRESHOLDS.THERMAL_POWER) {
      scramActive = true;
      scramReason = `TWR-1 HIGH NEUTRON FLUX (${thermalPower.toFixed(1)}% > ${SCRAM_THRESHOLDS.THERMAL_POWER}%)`;
      scramTime = simTime;
      triggeredScramReason = scramReason;
      nextControls = { ...controls, targetRodInsertion: 100 };
    } else if (interlocks.highTempArmed && coreOutletTemp > SCRAM_THRESHOLDS.CORE_OUTLET_TEMP) {
      scramActive = true;
      scramReason = `TWR-1 HIGH CORE OUTLET TEMP (${coreOutletTemp.toFixed(1)}°C > ${SCRAM_THRESHOLDS.CORE_OUTLET_TEMP}°C)`;
      scramTime = simTime;
      triggeredScramReason = scramReason;
      nextControls = { ...controls, targetRodInsertion: 100 };
    } else if (interlocks.overpressureArmed && primaryPressure > SCRAM_THRESHOLDS.PRIMARY_PRESSURE) {
      scramActive = true;
      scramReason = `TWR-1 PRIMARY OVERPRESSURE (${primaryPressure.toFixed(1)} bar > ${SCRAM_THRESHOLDS.PRIMARY_PRESSURE} bar)`;
      scramTime = simTime;
      triggeredScramReason = scramReason;
      nextControls = { ...controls, targetRodInsertion: 100 };
    } else if (
      interlocks.lowFlowArmed &&
      pumpSpeed < SCRAM_THRESHOLDS.LOW_FLOW_SPEED &&
      thermalPower > SCRAM_THRESHOLDS.LOW_FLOW_MIN_POWER
    ) {
      scramActive = true;
      scramReason = `TWR-1 LOW COOLANT FLOW TRIP (${pumpSpeed.toFixed(1)}% < ${SCRAM_THRESHOLDS.LOW_FLOW_SPEED}%)`;
      scramTime = simTime;
      triggeredScramReason = scramReason;
      nextControls = { ...controls, targetRodInsertion: 100 };
    }
  }

  if (coreOutletTemp > FAILURE_THRESHOLDS.CORE_MELTDOWN_TEMP) {
    coreFailed = true;
    failureReason = `FUEL CLADDING MELTDOWN (${coreOutletTemp.toFixed(1)}°C > ${FAILURE_THRESHOLDS.CORE_MELTDOWN_TEMP}°C)`;
    failureTime = simTime;
    triggeredFailureReason = failureReason;
  } else if (primaryPressure > FAILURE_THRESHOLDS.CONTAINMENT_RUPTURE_PRESSURE) {
    coreFailed = true;
    failureReason = `PRIMARY VESSEL & CONTAINMENT RUPTURE (${primaryPressure.toFixed(1)} bar > ${FAILURE_THRESHOLDS.CONTAINMENT_RUPTURE_PRESSURE} bar)`;
    failureTime = simTime;
    triggeredFailureReason = failureReason;
  }

  const powerRate = (thermalPower - prev.thermalPower) / dt;
  const powerTrend = classifyTrend(powerRate, 0.08);
  const tempTrend = classifyTrend(dOutletDt, 0.06);
  const pressureTrend = classifyTrend(dPressureDt, 0.05);

  return {
    nextState: {
      simTime,
      fissionPower: coreFailed ? 0 : fissionPower,
      decayHeat,
      thermalPower: coreFailed ? decayHeat : thermalPower,
      precursor,
      reactivity,
      rodInsertion,
      coreInletTemp,
      coreOutletTemp,
      coreAvgTemp,
      primaryPressure,
      pressurizerLevel,
      pumpSpeed,
      sgPressure,
      sgLevel,
      turbineValveActual,
      steamFlowPct: coreFailed ? 0 : steamFlowPct,
      turbineRpm,
      electricalOutput: coreFailed ? 0 : electricalOutput,
      xenonLevel,
      iodineLevel,
      subcoolingMargin,
      powerTrend,
      tempTrend,
      pressureTrend,
      scramActive,
      scramReason,
      scramTime,
      coreFailed,
      failureReason,
      failureTime,
      sensorOutletTempOffset,
      sensorPressureOffset,
    },
    nextControls,
    triggeredScramReason,
    triggeredFailureReason,
  };
}

export function evaluateAlarms(
  state: ReactorState,
  interlocks: SafetyInterlocks
): AlarmStatus {
  if (state.coreFailed) {
    return {
      highFlux: 'red',
      highTemp: 'red',
      overpressure: 'red',
      lowFlow: 'red',
      sgLowLevel: 'red',
      safetyBypass: areAllSafetiesArmed(interlocks) ? 'ok' : 'amber',
      scramActive: 'red',
    };
  }

  const displayTemp = state.coreOutletTemp + state.sensorOutletTempOffset;
  const displayPressure = state.primaryPressure + state.sensorPressureOffset;

  const highFlux: AlarmSeverity =
    state.thermalPower > SCRAM_THRESHOLDS.THERMAL_POWER
      ? 'red'
      : state.thermalPower > 106
      ? 'amber'
      : 'ok';

  const highTemp: AlarmSeverity =
    displayTemp > SCRAM_THRESHOLDS.CORE_OUTLET_TEMP ||
    (state.coreAvgTemp > 140 && state.subcoolingMargin < 5)
      ? 'red'
      : displayTemp > 332 || (state.coreAvgTemp > 140 && state.subcoolingMargin < 14)
      ? 'amber'
      : 'ok';

  const overpressure: AlarmSeverity =
    displayPressure > SCRAM_THRESHOLDS.PRIMARY_PRESSURE
      ? 'red'
      : displayPressure > 165 || (state.coreAvgTemp > 260 && displayPressure < 130)
      ? 'amber'
      : 'ok';

  const lowFlow: AlarmSeverity =
    state.pumpSpeed < 20 && state.thermalPower > 5
      ? 'red'
      : state.pumpSpeed < 60 && state.thermalPower > 15
      ? 'amber'
      : 'ok';

  const sgLowLevel: AlarmSeverity =
    state.sgLevel < 30 ? 'red' : state.sgLevel < 45 ? 'amber' : 'ok';

  const safetyBypass: AlarmSeverity = areAllSafetiesArmed(interlocks) ? 'ok' : 'amber';

  const scramActive: AlarmSeverity = state.scramActive ? 'red' : 'ok';

  return {
    highFlux,
    highTemp,
    overpressure,
    lowFlow,
    sgLowLevel,
    safetyBypass,
    scramActive,
  };
}

export function formatSimClock(totalSeconds: number): string {
  const s = Math.floor(totalSeconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
