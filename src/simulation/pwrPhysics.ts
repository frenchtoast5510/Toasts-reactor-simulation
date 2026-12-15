export type SimSpeed = 0 | 0.25 | 0.5 | 1 | 2;
export type HeaterMode = 'off' | 'auto' | 'boost';
export type SprayMode = 'off' | 'auto' | 'open';
export type TrendDirection = 'up' | 'down' | 'steady';
export type GridLoadMode = 'manual' | 'dynamic' | 'ramp';
export type EndingSequence = 'meltdown' | 'blowout' | null;
export type FailureKind = 'meltdown' | 'blowout' | null;
export type MoeTolerancePreset = 10 | 25 | 50 | 100 | 'pct2_5';
export type RefuelStage = null | 'unlatch' | 'extract' | 'load' | 'refill';

export const DEFAULT_MOE_TOLERANCE: MoeTolerancePreset = 25;

export interface ReactorUpgrades {
  thermalPowerCap: number;
  coreTempCeiling: number;
  primaryPressureRating: number;
  turbineOutputBoost: number;
  crdDrive: number;
  rcpCooling: number;
  pressurizerControl: number;
  moeGovernor: number;
  fuelEfficiency: number;
  faultDampener: number;
}

export const DEFAULT_REACTOR_UPGRADES: ReactorUpgrades = {
  thermalPowerCap: 0,
  coreTempCeiling: 0,
  primaryPressureRating: 0,
  turbineOutputBoost: 0,
  crdDrive: 0,
  rcpCooling: 0,
  pressurizerControl: 0,
  moeGovernor: 0,
  fuelEfficiency: 0,
  faultDampener: 0,
};

export function getMoeToleranceMWe(
  gridDemand: number,
  preset: MoeTolerancePreset,
  moeUpgradeLevel: number = 0
): number {
  const base =
    preset === 'pct2_5' ? Math.max(5, Math.round(gridDemand * 0.025)) : preset;
  return base + Math.max(0, moeUpgradeLevel) * 10;
}

export function formatMoeToleranceLabel(preset: MoeTolerancePreset): string {
  if (preset === 'pct2_5') return '+/- 2.5%';
  return `+/- ${preset} MWe`;
}

export interface FaultState {
  pumpTrip: boolean;
  pumpCavitation: boolean;
  steamLineLeak: boolean;
  controlRodStuck: boolean;
  condenserVacuumDegradation: boolean;
  pressurizerFault: boolean;
  gridLoadRejection: boolean;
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
  gridLoadMode: GridLoadMode;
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
  effectiveFlowPct: number;
  sgPressure: number;
  sgLevel: number;
  turbineValveActual: number;
  steamFlowPct: number;
  turbineRpm: number;
  electricalOutput: number;
  xenonLevel: number;
  iodineLevel: number;
  coreFuel: number;
  moeInBandTime: number;
  moeOutOfBandTime: number;
  subcoolingMargin: number;
  powerTrend: TrendDirection;
  tempTrend: TrendDirection;
  pressureTrend: TrendDirection;
  scramActive: boolean;
  scramReason: string | null;
  scramTime: number | null;
  coreFailed: boolean;
  failureKind: FailureKind;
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

export interface ReactorLimitsConfig {
  powerMin: number;
  powerMax: number;
  tempMin: number;
  tempMax: number;
  pressureMin: number;
  pressureMax: number;
}

export const DEFAULT_REACTOR_LIMITS: ReactorLimitsConfig = {
  powerMin: 0,
  powerMax: 132,
  tempMin: 30,
  tempMax: 358,
  pressureMin: 0,
  pressureMax: 188,
};

export interface DerivedReactorLimits {
  powerMin: number;
  powerMax: number;
  powerSafeMin: number;
  powerSafeMax: number;
  powerWarn: number;
  scramPower: number;
  nominalPower: number;
  tempMin: number;
  tempMax: number;
  tempSafeMin: number;
  tempSafeMax: number;
  tempWarn: number;
  scramTemp: number;
  meltdownTemp: number;
  nominalOutletTemp: number;
  nominalAvgTemp: number;
  pressureMin: number;
  pressureMax: number;
  pressureSafeMin: number;
  pressureSafeMax: number;
  pressureWarn: number;
  scramPressure: number;
  rupturePressure: number;
  nominalPressure: number;
  nominalSgPressure: number;
  maxElectricalMWe: number;
  maxGridDemand: number;
  electricalSafeMin: number;
  electricalSafeMax: number;
  nominalElectricalMWe: number;
}

export function deriveReactorLimits(
  config: ReactorLimitsConfig = DEFAULT_REACTOR_LIMITS,
  upgrades: ReactorUpgrades = DEFAULT_REACTOR_UPGRADES
): DerivedReactorLimits {
  const boostedPowerMax = config.powerMax + upgrades.thermalPowerCap * 25;
  const boostedTempMax = config.tempMax + upgrades.coreTempCeiling * 22;
  const boostedPressureMax = config.pressureMax + upgrades.primaryPressureRating * 16;

  const powerMin = Math.round(clamp(config.powerMin, 0, 100));
  const scramPower = Math.round(clamp(boostedPowerMax, Math.max(powerMin + 40, 60), 500));
  const pSpan = scramPower - powerMin;

  let powerGaugeMax: number;
  let powerSafeMin: number;
  let powerSafeMax: number;
  let nominalPower: number;

  if (powerMin === 0 && scramPower === 132) {
    powerGaugeMax = 180;
    powerSafeMin = 85;
    powerSafeMax = 112;
    nominalPower = 100;
  } else {
    powerGaugeMax = Math.round(scramPower + Math.max(24, Math.min(80, pSpan * 0.16)));
    powerSafeMax = Math.round(scramPower - Math.max(8, pSpan * 0.14));
    if (powerMin <= 95 && powerSafeMax >= 100) {
      powerSafeMin = Math.max(powerMin, Math.min(85, powerSafeMax - 12));
      nominalPower = 100;
    } else if (powerMin <= 100 && powerSafeMax >= 100) {
      powerSafeMin = powerMin;
      nominalPower = 100;
    } else {
      powerSafeMin = Math.round(powerMin + pSpan * 0.58);
      nominalPower = Math.round((powerSafeMin + powerSafeMax) / 2);
    }
  }
  const powerWarn = powerSafeMax;

  const tempMin = Math.round(clamp(config.tempMin, 30, 200));
  const scramTemp = Math.round(clamp(boostedTempMax, Math.max(tempMin + 80, 150), 800));
  const tSpan = scramTemp - tempMin;

  let tempGaugeMax: number;
  let tempSafeMin: number;
  let tempSafeMax: number;
  let meltdownTemp: number;
  let nominalOutletTemp: number;
  let nominalAvgTemp: number;

  if (tempMin === 30 && scramTemp === 358) {
    tempGaugeMax = 440;
    tempSafeMin = 295;
    tempSafeMax = 336;
    meltdownTemp = 435;
    nominalOutletTemp = 325;
    nominalAvgTemp = 307.5;
  } else {
    meltdownTemp = Math.round(scramTemp + Math.max(55, Math.min(120, tSpan * 0.15)));
    tempGaugeMax = Math.round(meltdownTemp + 15);
    tempSafeMax = Math.round(scramTemp - Math.max(18, tSpan * 0.09));
    if (tempMin <= 290 && tempSafeMax >= 325) {
      tempSafeMin = Math.max(tempMin + 10, 295);
      nominalOutletTemp = 325;
      nominalAvgTemp = 307.5;
    } else {
      tempSafeMin = Math.round(tempMin + tSpan * 0.62);
      nominalOutletTemp = Math.round((tempSafeMin + tempSafeMax) / 2);
      nominalAvgTemp = nominalOutletTemp - 17.5;
    }
  }
  const tempWarn = tempSafeMax;

  const pressureMin = Math.round(clamp(config.pressureMin, 0, 100));
  const scramPressure = Math.round(clamp(boostedPressureMax, Math.max(pressureMin + 50, 80), 300));
  const prSpan = scramPressure - pressureMin;

  let pressureGaugeMax: number;
  let pressureSafeMin: number;
  let pressureSafeMax: number;
  let rupturePressure: number;
  let nominalPressure: number;
  let nominalSgPressure: number;

  if (pressureMin === 0 && scramPressure === 188) {
    pressureGaugeMax = 235;
    pressureSafeMin = 145;
    pressureSafeMax = 165;
    rupturePressure = 228;
    nominalPressure = 155;
    nominalSgPressure = 68.0;
  } else {
    rupturePressure = Math.round(scramPressure + Math.max(30, Math.min(55, prSpan * 0.18)));
    pressureGaugeMax = Math.round(rupturePressure + 10);
    pressureSafeMax = Math.round(scramPressure - Math.max(16, prSpan * 0.11));
    if (pressureMin <= 140 && pressureSafeMax >= 155) {
      pressureSafeMin = Math.max(pressureMin + 5, 145);
      nominalPressure = 155;
      nominalSgPressure = 68.0;
    } else {
      pressureSafeMin = Math.round(pressureMin + prSpan * 0.58);
      nominalPressure = Math.round((pressureSafeMin + pressureSafeMax) / 2);
      nominalSgPressure = Math.max(25, Math.round(68.0 * (nominalPressure / 155) * 10) / 10);
    }
  }
  const pressureWarn = pressureSafeMax;

  const maxElectricalMWe = 1000 + upgrades.turbineOutputBoost * 125;
  const maxGridDemand = maxElectricalMWe;
  const electricalSafeMin = 800;
  const electricalSafeMax = maxElectricalMWe;
  const nominalElectricalMWe = Math.min(maxElectricalMWe, Math.round(1000 * (nominalPower / 100)));

  return {
    powerMin,
    powerMax: powerGaugeMax,
    powerSafeMin,
    powerSafeMax,
    powerWarn,
    scramPower,
    nominalPower,
    tempMin,
    tempMax: tempGaugeMax,
    tempSafeMin,
    tempSafeMax,
    tempWarn,
    scramTemp,
    meltdownTemp,
    nominalOutletTemp,
    nominalAvgTemp,
    pressureMin,
    pressureMax: pressureGaugeMax,
    pressureSafeMin,
    pressureSafeMax,
    pressureWarn,
    scramPressure,
    rupturePressure,
    nominalPressure,
    nominalSgPressure,
    maxElectricalMWe,
    maxGridDemand,
    electricalSafeMin,
    electricalSafeMax,
    nominalElectricalMWe,
  };
}

export const OPERATING_LIMITS = {
  MAX_THERMAL_POWER: 180,
  MAX_ELECTRICAL_MWE: 1000,
  MAX_GRID_DEMAND: 1000,
} as const;

export const SCRAM_THRESHOLDS = {
  THERMAL_POWER: 132,
  CORE_OUTLET_TEMP: 358,
  PRIMARY_PRESSURE: 188,
  LOW_FLOW_SPEED: 15,
  LOW_FLOW_MIN_POWER: 25,
} as const;

export const FAILURE_THRESHOLDS = {
  CORE_MELTDOWN_TEMP: 435,
  CONTAINMENT_RUPTURE_PRESSURE: 228,
} as const;

export function createDefaultInterlocks(): SafetyInterlocks {
  return {
    highFluxArmed: true,
    highTempArmed: true,
    overpressureArmed: true,
    lowFlowArmed: true,
  };
}

export function createEmptyFaults(): FaultState {
  return {
    pumpTrip: false,
    pumpCavitation: false,
    steamLineLeak: false,
    controlRodStuck: false,
    condenserVacuumDegradation: false,
    pressurizerFault: false,
    gridLoadRejection: false,
    sensorDrift: false,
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
  interlocks: SafetyInterlocks,
  limits: ReactorLimitsConfig = DEFAULT_REACTOR_LIMITS,
  upgrades: ReactorUpgrades = DEFAULT_REACTOR_UPGRADES
): boolean {
  if (state.coreFailed) return false;
  const d = deriveReactorLimits(limits, upgrades);
  if (interlocks.highFluxArmed && state.thermalPower >= d.scramPower - 3) {
    return false;
  }
  if (interlocks.highTempArmed && state.coreOutletTemp >= d.scramTemp - 4) {
    return false;
  }
  if (interlocks.overpressureArmed && state.primaryPressure >= d.scramPressure - 4) {
    return false;
  }
  if (
    interlocks.lowFlowArmed &&
    state.effectiveFlowPct < SCRAM_THRESHOLDS.LOW_FLOW_SPEED &&
    state.thermalPower > SCRAM_THRESHOLDS.LOW_FLOW_MIN_POWER
  ) {
    return false;
  }
  return true;
}

export interface RefuelReadiness {
  powerZero: boolean;
  rodsInserted: boolean;
  tempSafe: boolean;
  canRefuel: boolean;
}

export function checkRefuelReadiness(state: ReactorState): RefuelReadiness {
  const powerZero = state.thermalPower <= 15.0;
  const rodsInserted = state.rodInsertion >= 60.0;
  const tempSafe = state.coreOutletTemp < 180.0;
  return {
    powerZero,
    rodsInserted,
    tempSafe,
    canRefuel: !state.coreFailed && powerZero && rodsInserted && tempSafe,
  };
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
      effectiveFlowPct: 100.0,
      sgPressure: 68.0,
      sgLevel: 65.0,
      turbineValveActual: 74.1,
      steamFlowPct: 100.0,
      turbineRpm: 1800,
      electricalOutput: 1000.0,
      xenonLevel: 35.0,
      iodineLevel: 35.0,
      coreFuel: 100.0,
      moeInBandTime: 0,
      moeOutOfBandTime: 0,
      subcoolingMargin: saturationTempC(155.0) - 325.0,
      powerTrend: 'steady',
      tempTrend: 'steady',
      pressureTrend: 'steady',
      scramActive: false,
      scramReason: null,
      scramTime: null,
      coreFailed: false,
      failureKind: null,
      failureReason: null,
      failureTime: null,
      sensorOutletTempOffset: 0,
      sensorPressureOffset: 0,
    },
    controls: {
      targetRodInsertion: 32.0,
      targetPumpSpeed: 100.0,
      turbineValve: 74.1,
      condenserPump: true,
      heaterMode: 'auto',
      sprayMode: 'auto',
      pressureTrimOffset: 0,
      gridDemand: 1000,
      gridLoadMode: 'manual',
    },
    faults: createEmptyFaults(),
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
      effectiveFlowPct: 80.0,
      sgPressure: 66.0,
      sgLevel: 65.0,
      turbineValveActual: 19.1,
      steamFlowPct: 25.0,
      turbineRpm: 1790,
      electricalOutput: 250.0,
      xenonLevel: 18.0,
      iodineLevel: 18.0,
      coreFuel: 100.0,
      moeInBandTime: 0,
      moeOutOfBandTime: 0,
      subcoolingMargin: saturationTempC(154.0) - 291.0,
      powerTrend: 'steady',
      tempTrend: 'steady',
      pressureTrend: 'steady',
      scramActive: false,
      scramReason: null,
      scramTime: null,
      coreFailed: false,
      failureKind: null,
      failureReason: null,
      failureTime: null,
      sensorOutletTempOffset: 0,
      sensorPressureOffset: 0,
    },
    controls: {
      targetRodInsertion: 51.0,
      targetPumpSpeed: 80.0,
      turbineValve: 19.1,
      condenserPump: true,
      heaterMode: 'auto',
      sprayMode: 'auto',
      pressureTrimOffset: 0,
      gridDemand: 250,
      gridLoadMode: 'manual',
    },
    faults: createEmptyFaults(),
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
      effectiveFlowPct: 0.0,
      sgPressure: 1.0,
      sgLevel: 76.0,
      turbineValveActual: 0.0,
      steamFlowPct: 0.0,
      turbineRpm: 0,
      electricalOutput: 0.0,
      xenonLevel: 0.0,
      iodineLevel: 0.0,
      coreFuel: 100.0,
      moeInBandTime: 0,
      moeOutOfBandTime: 0,
      subcoolingMargin: saturationTempC(1.0) - 30.0,
      powerTrend: 'steady',
      tempTrend: 'steady',
      pressureTrend: 'steady',
      scramActive: false,
      scramReason: null,
      scramTime: null,
      coreFailed: false,
      failureKind: null,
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
      gridDemand: 800,
      gridLoadMode: 'manual',
    },
    faults: createEmptyFaults(),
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
  dt: number,
  options?: {
    reactorAutoMode?: boolean;
    autoMatchGrid?: boolean;
    endingSequence?: EndingSequence;
    limits?: ReactorLimitsConfig;
    moeTolerance?: MoeTolerancePreset;
    refuelingActive?: boolean;
    prepForRefuel?: boolean;
    upgrades?: ReactorUpgrades;
  }
): StepResult {
  const simTime = prev.simTime + dt;
  const reactorAutoMode = options?.reactorAutoMode ?? false;
  const autoMatchGrid = options?.autoMatchGrid ?? false;
  const endingSequence = options?.endingSequence ?? null;
  const upgrades = options?.upgrades ?? DEFAULT_REACTOR_UPGRADES;
  const lim = deriveReactorLimits(options?.limits ?? DEFAULT_REACTOR_LIMITS, upgrades);
  const moeTolerance = options?.moeTolerance ?? DEFAULT_MOE_TOLERANCE;
  const refuelingActive = options?.refuelingActive ?? false;
  const prepForRefuel = options?.prepForRefuel ?? false;
  const crdSpeedMult = 1 + upgrades.crdDrive * 0.25;
  const rcpCoolingMult = 1 + upgrades.rcpCooling * 0.1;
  const rcpAccelMult = 1 + upgrades.rcpCooling * 0.2;
  const pzrResponseMult = 1 + upgrades.pressurizerControl * 0.25;
  const govSpeedMult = 1 + upgrades.faultDampener * 0.25 + upgrades.moeGovernor * 0.1;
  const turbineEffBoost = 1 + upgrades.turbineOutputBoost * 0.04;
  const fuelBurnMult = Math.max(0.35, 1 - upgrades.fuelEfficiency * 0.15);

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
        effectiveFlowPct: 0,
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

  let nextControls = { ...controls };
  let scramActive = prev.scramActive;
  let scramReason = prev.scramReason;
  let scramTime = prev.scramTime;
  let triggeredScramReason: string | null = null;
  let coreFailed = false;
  let failureKind: FailureKind = null;
  let failureReason: string | null = null;
  let failureTime: number | null = null;
  let triggeredFailureReason: string | null = null;

  if (nextControls.gridLoadMode === 'dynamic') {
    const baseSwing =
      680 +
      190 * Math.sin(simTime * 0.055) +
      95 * Math.sin(simTime * 0.145 + 0.9) +
      (Math.floor(simTime / 28) % 2 === 0 ? 45 : -55);
    const quantized = Math.round(clamp(baseSwing, 350, lim.maxGridDemand) / 25) * 25;
    nextControls.gridDemand = quantized;
  } else if (nextControls.gridLoadMode === 'ramp') {
    const phase = (simTime % 90) / 90;
    const tri = phase < 0.5 ? phase * 2 : 2 - phase * 2;
    const rampLoad = 250 + tri * (lim.maxGridDemand - 250);
    nextControls.gridDemand = Math.round(clamp(rampLoad, 0, lim.maxGridDemand) / 25) * 25;
  } else if (nextControls.gridDemand > lim.maxGridDemand) {
    nextControls.gridDemand = lim.maxGridDemand;
  }

  if (endingSequence === 'meltdown') {
    nextControls.targetRodInsertion = 0;
    nextControls.targetPumpSpeed = 0;
    nextControls.condenserPump = false;
    nextControls.turbineValve = 0;
    nextControls.heaterMode = 'off';
    nextControls.sprayMode = 'off';
  } else if (endingSequence === 'blowout') {
    nextControls.targetRodInsertion = 6;
    nextControls.targetPumpSpeed = 35;
    nextControls.condenserPump = false;
    nextControls.turbineValve = 0;
    nextControls.heaterMode = 'boost';
    nextControls.sprayMode = 'off';
  } else if (reactorAutoMode && !scramActive) {
    const maxAutoPower = clamp(lim.powerSafeMax, 12, Math.min(125, lim.scramPower * 0.94));
    const rawTargetPower = faults.gridLoadRejection
      ? 22
      : clamp(nextControls.gridDemand / 10.0, 12, maxAutoPower);
    const thermalDerate =
      prev.coreOutletTemp > lim.tempWarn
        ? clamp((prev.coreOutletTemp - lim.tempWarn) * 3.5, 0, 45)
        : 0;
    const targetPower = clamp(rawTargetPower - thermalDerate, 10, maxAutoPower);

    if (!faults.controlRodStuck && !refuelingActive) {
      const modFb = -15 * (prev.coreAvgTemp - 290.0);
      const dopFb = -3.5 * targetPower;
      const xenFb = -20.7142857 * prev.xenonLevel;
      const lowFuelRatioAuto = prev.coreFuel < 20 ? clamp(prev.coreFuel / 20, 0, 1) : 1;
      const fuelPenAuto = prev.coreFuel < 20 ? -(1 - lowFuelRatioAuto) * 1600 : 0;
      const eqRod = 42.7 + (modFb + dopFb + xenFb + fuelPenAuto) / 125;
      const powerErr = targetPower - prev.thermalPower;
      const desiredRho = clamp(powerErr * 15.0 - prev.reactivity * 0.45, -360, 360);
      const desiredRod = clamp(eqRod - desiredRho / 125, 0, 97);
      const autoRodRate = 5.0 * crdSpeedMult * dt;
      const rodDiff = desiredRod - nextControls.targetRodInsertion;
      nextControls.targetRodInsertion =
        Math.round(
          clamp(
            nextControls.targetRodInsertion + clamp(rodDiff, -autoRodRate, autoRodRate),
            0,
            100
          ) * 100
        ) / 100;
    }

    if (!faults.pumpTrip) {
      const desiredPump = clamp(56 + targetPower * 0.42, 56, 100);
      const pumpStep = clamp(desiredPump - nextControls.targetPumpSpeed, -14 * dt, 14 * dt);
      nextControls.targetPumpSpeed =
        Math.round(clamp(nextControls.targetPumpSpeed + pumpStep, 0, 100) * 10) / 10;
    }

    if (!faults.pressurizerFault) {
      const lowPressTrigger = lim.pressureSafeMin - 5;
      nextControls.heaterMode = prev.primaryPressure < lowPressTrigger ? 'boost' : 'auto';
      nextControls.sprayMode = 'auto';
    }
    if (!faults.condenserVacuumDegradation) {
      nextControls.condenserPump = true;
    }
  }

  if (prepForRefuel && !endingSequence && !refuelingActive) {
    if (!faults.controlRodStuck) {
      nextControls.targetRodInsertion = Math.max(nextControls.targetRodInsertion, 85);
    }
    if (!faults.pumpTrip) {
      nextControls.targetPumpSpeed = 100;
    }
    nextControls.condenserPump = true;
    nextControls.heaterMode = 'off';
    nextControls.sprayMode = 'auto';
    nextControls.turbineValve = 45;
  }

  if ((reactorAutoMode || autoMatchGrid) && !endingSequence && !prepForRefuel && !faults.gridLoadRejection) {
    const condEff = nextControls.condenserPump
      ? faults.condenserVacuumDegradation
        ? 0.52
        : 1.0
      : 0.28;
    const condFac = nextControls.condenserPump
      ? faults.condenserVacuumDegradation
        ? 0.58
        : 1.0
      : 0.42;
    const targetQTurbine = nextControls.gridDemand / (10.0 * condEff * turbineEffBoost);
    const denom = Math.max(
      0.05,
      (prev.sgPressure / 68.0) * condFac * 135.0
    );
    const targetValve = clamp((targetQTurbine / denom) * 100, 0, 100);
    const maxValveStep = 16.0 * govSpeedMult * dt;
    const valveDelta = clamp(targetValve - nextControls.turbineValve, -maxValveStep, maxValveStep);
    nextControls.turbineValve =
      Math.round(clamp(nextControls.turbineValve + valveDelta, 0, 100) * 100) / 100;
  }

  if (refuelingActive) {
    nextControls.targetRodInsertion = Math.max(nextControls.targetRodInsertion, 85);
  }

  let rodInsertion = prev.rodInsertion;
  if (refuelingActive) {
    rodInsertion = Math.max(rodInsertion, 85);
  } else if (scramActive) {
    const scramDropRate = 48.0;
    rodInsertion = Math.min(100, rodInsertion + scramDropRate * dt);
  } else if (!faults.controlRodStuck) {
    const rodSpeed = (prepForRefuel ? 18.0 : 6.5) * crdSpeedMult;
    const diff = nextControls.targetRodInsertion - rodInsertion;
    const step = clamp(diff, -rodSpeed * dt, rodSpeed * dt);
    rodInsertion = clamp(rodInsertion + step, 0, 100);
  }

  const targetPump = faults.pumpTrip ? 0 : nextControls.targetPumpSpeed;
  const pumpAccelRate = faults.pumpTrip ? 9.5 : 18.0 * rcpAccelMult;
  const pumpDiff = targetPump - prev.pumpSpeed;
  const pumpSpeed = clamp(
    prev.pumpSpeed + clamp(pumpDiff, -pumpAccelRate * dt, pumpAccelRate * dt),
    0,
    100
  );

  const cavitationFactor = faults.pumpCavitation
    ? 0.54 + 0.1 * Math.sin(simTime * 5.2)
    : 1.0;
  const effectiveFlowPct = clamp(pumpSpeed * cavitationFactor, 0, 100);

  const valveRate = 22.0 * govSpeedMult;
  const valveDiff = nextControls.turbineValve - prev.turbineValveActual;
  const turbineValveActual = clamp(
    prev.turbineValveActual + clamp(valveDiff, -valveRate * dt, valveRate * dt),
    0,
    100
  );

  const fuelBurnRate = refuelingActive ? 0 : 0.00035 * prev.thermalPower * fuelBurnMult;
  const coreFuel = clamp(prev.coreFuel - fuelBurnRate * dt, 0, 100);
  const lowFuelRatio = coreFuel < 20 ? clamp(coreFuel / 20, 0, 1) : 1;
  const fuelRodEfficiency =
    coreFuel < 20 ? 0.55 + upgrades.fuelEfficiency * 0.05 + (0.45 - upgrades.fuelEfficiency * 0.05) * lowFuelRatio : 1.0;
  const fuelReactivityPenalty =
    coreFuel <= 0.01 ? -2600 : coreFuel < 20 ? -(1 - lowFuelRatio) * 1600 * Math.max(0.7, 1 - upgrades.fuelEfficiency * 0.1) : 0;

  const extraHeadroomFactor = Math.max(1, lim.scramPower / 132);
  const lowRodBonus =
    rodInsertion < 28 ? (28 - rodInsertion) * 125 * (extraHeadroomFactor - 1) : 0;
  const rawRodReactivity = (42.7 - rodInsertion) * 125 + lowRodBonus;
  const baseRodReactivity =
    rawRodReactivity > 0 ? rawRodReactivity * fuelRodEfficiency : rawRodReactivity;
  const moderatorFeedback = -15 * (prev.coreAvgTemp - 290.0);
  const dopplerFeedback = -3.5 * prev.thermalPower;
  const xenonFeedback = -20.7142857 * prev.xenonLevel;
  const reactivity = clamp(
    baseRodReactivity +
      moderatorFeedback +
      dopplerFeedback +
      xenonFeedback +
      fuelReactivityPenalty,
    -10000,
    3600 * extraHeadroomFactor
  );

  const beta = 650;
  const rhoDollar = clamp(reactivity / beta, -16, 0.86);
  const tauPrompt = 0.42;
  const lambdaDelay = 0.085;
  const neutronSource =
    coreFuel <= 0.01 || refuelingActive || (rodInsertion > 97 && reactivity < -2400)
      ? 0
      : 0.015;

  const dFissionDt =
    ((rhoDollar - 1) / tauPrompt) * prev.fissionPower +
    (1 / tauPrompt) * prev.precursor +
    neutronSource;
  const dPrecursorDt = lambdaDelay * (prev.fissionPower - prev.precursor);

  const maxFission = Math.max(175, lim.powerMax * 1.05);
  const fissionPower = clamp(prev.fissionPower + dFissionDt * dt, 0, maxFission);
  const precursor = clamp(prev.precursor + dPrecursorDt * dt, 0, maxFission);

  const decayTarget = 0.055 * prev.thermalPower;
  const decayTau = 36.0;
  let decayHeat = clamp(
    prev.decayHeat + ((decayTarget - prev.decayHeat) / decayTau) * dt,
    0,
    Math.max(14, lim.powerMax * 0.08)
  );
  if (fissionPower < 0.05 && rodInsertion >= 99.5 && decayHeat < 0.12) {
    decayHeat = 0;
  }

  const thermalPower = clamp(
    fissionPower + decayHeat,
    0,
    Math.max(180, lim.powerMax)
  );

  const dIodineDt = 0.006 * (thermalPower * 0.35 - prev.iodineLevel);
  const iodineLevel = clamp(prev.iodineLevel + dIodineDt * dt, 0, 100);

  const burnoutRate = 0.005 + 0.0000625 * thermalPower;
  const dXenonDt = 0.01125 * iodineLevel - burnoutRate * prev.xenonLevel;
  const xenonLevel = clamp(prev.xenonLevel + dXenonDt * dt, 0, 100);

  const flowFraction = Math.max(0.08, effectiveFlowPct / 100);
  const sgSatTemp = saturationTempC(prev.sgPressure);

  const sgTempDelta = Math.max(0, prev.coreAvgTemp - sgSatTemp);
  const sgLevelFactor = Math.pow(clamp(prev.sgLevel, 5, 100) / 65, 0.4);
  const sequenceCoolingCut =
    endingSequence === 'meltdown' ? 0.14 : endingSequence === 'blowout' ? 0.35 : 1.0;
  const uSG =
    (100 / 24.0) *
    Math.pow(flowFraction, 0.55) *
    sgLevelFactor *
    sequenceCoolingCut *
    rcpCoolingMult;
  const qSG = uSG * sgTempDelta;

  const pumpHeat = 0.8 * (pumpSpeed / 100);
  const ambientLoss = 0.8 * ((prev.coreAvgTemp - 30) / 277.5);
  const auxCooldownHeat =
    prepForRefuel && prev.coreAvgTemp > 140 && pumpSpeed >= 40
      ? (prev.coreAvgTemp - 110) * 1.45 * (pumpSpeed / 100)
      : 0;

  const meltdownScale = Math.max(1, (lim.meltdownTemp - 300) / 135);
  const primaryThermalInertia =
    endingSequence === 'meltdown' ? 11.5 / meltdownScale : 24.0;
  const dTAvgDt =
    (thermalPower + pumpHeat - qSG - ambientLoss - auxCooldownHeat) / primaryThermalInertia;
  const maxCoreTemp = Math.max(650, lim.meltdownTemp + 150);
  const coreAvgTemp = clamp(prev.coreAvgTemp + dTAvgDt * dt, 30, maxCoreTemp);

  const deltaTTarget =
    (35.0 * (thermalPower / 100.0)) /
    Math.pow(flowFraction, 0.72);
  const targetInlet = clamp(coreAvgTemp - deltaTTarget / 2, 30, maxCoreTemp - 40);
  const targetOutlet = clamp(coreAvgTemp + deltaTTarget / 2, 30, maxCoreTemp + 50);

  const dInletDt = (targetInlet - prev.coreInletTemp) / 6.0;
  const dOutletDt = (targetOutlet - prev.coreOutletTemp) / (prepForRefuel ? 2.4 : 4.2);
  const coreInletTemp = prev.coreInletTemp + dInletDt * dt;
  const coreOutletTemp = prev.coreOutletTemp + dOutletDt * dt;

  const condenserFactor = nextControls.condenserPump
    ? faults.condenserVacuumDegradation
      ? 0.58
      : 1.0
    : 0.42;
  const rawQTurbine =
    (turbineValveActual / 100) *
    (prev.sgPressure / 68.0) *
    condenserFactor *
    135.0;
  const qTurbine = faults.gridLoadRejection ? rawQTurbine * 0.18 : rawQTurbine;
  const qLeak = faults.steamLineLeak
    ? 34.0 * (prev.sgPressure / 68.0)
    : 0;

  const dSgPressureDt = (qSG - qTurbine - qLeak) * 0.11;
  const sgPressure = clamp(prev.sgPressure + dSgPressureDt * dt, 1.0, Math.max(125.0, lim.scramPressure * 0.9));

  const feedwaterMultiplier = faults.condenserVacuumDegradation ? 0.25 : 1.0;
  const feedwaterSupply =
    clamp((65.0 - prev.sgLevel) * 0.22 + qTurbine * 0.015, 0, 2.8) *
    feedwaterMultiplier;
  const steamBoilOff = (qTurbine + qLeak * 1.45) * 0.015;
  const sgLevel = clamp(prev.sgLevel + (feedwaterSupply - steamBoilOff) * dt, 0, 100);

  const steamFlowPct = clamp(qTurbine, 0, Math.max(175, lim.scramPower * 1.1));

  const condenserEfficiency = nextControls.condenserPump
    ? faults.condenserVacuumDegradation
      ? 0.52
      : 1.0
    : 0.28;
  const rawMWe = faults.gridLoadRejection
    ? 0
    : Math.min(lim.maxElectricalMWe, qTurbine * 10.0 * condenserEfficiency * turbineEffBoost);
  const electricalOutput = clamp(
    prev.electricalOutput + ((rawMWe - prev.electricalOutput) / 1.4) * dt,
    0,
    lim.maxElectricalMWe
  );

  const targetRpm = faults.gridLoadRejection
    ? turbineValveActual > 5 && sgPressure > 15
      ? 2120
      : 0
    : turbineValveActual > 1 && sgPressure > 10 && nextControls.condenserPump
    ? clamp(1650 + (qTurbine / 100) * 150, 0, 2050)
    : turbineValveActual > 1 && sgPressure > 10
    ? clamp(900 + (qTurbine / 100) * 150, 0, 1250)
    : 0;
  const rpmTau = targetRpm > prev.turbineRpm ? 3.5 : 8.5;
  const turbineRpm =
    targetRpm === 0 && prev.turbineRpm < 6
      ? 0
      : clamp(prev.turbineRpm + ((targetRpm - prev.turbineRpm) / rpmTau) * dt, 0, 2200);

  const thermalExpansionSlope =
    (lim.nominalPressure - 1.0) / Math.max(50, lim.nominalAvgTemp - 30.0);
  const thermalExpansionPressure =
    1.0 + Math.max(0, coreAvgTemp - 30.0) * thermalExpansionSlope;
  const leakLevelDrop = faults.steamLineLeak ? -14.0 : 0;
  const targetPzrLevel = clamp(
    24.0 + (coreAvgTemp - 30.0) * (36.0 / 277.5) + leakLevelDrop,
    10,
    94
  );
  const pressurizerLevel = clamp(
    prev.pressurizerLevel + ((targetPzrLevel - prev.pressurizerLevel) / 7.5) * dt,
    5,
    98
  );

  const baseAutoTarget =
    coreAvgTemp > 190.0 ? lim.nominalPressure : Math.max(35.0, thermalExpansionPressure);
  const autoTargetPressure = clamp(
    baseAutoTarget + nextControls.pressureTrimOffset,
    25,
    Math.max(220, lim.rupturePressure - 8)
  );
  let pressureTrimRate = 0;

  if (!faults.pressurizerFault) {
    if (nextControls.heaterMode === 'boost') {
      pressureTrimRate += 2.6 * pzrResponseMult;
    } else if (
      nextControls.heaterMode === 'auto' &&
      prev.primaryPressure < autoTargetPressure - 1.2
    ) {
      pressureTrimRate += clamp(
        (autoTargetPressure - prev.primaryPressure) * 0.35 * pzrResponseMult,
        0,
        1.8 * pzrResponseMult
      );
    }
  } else {
    pressureTrimRate -= 1.65;
  }

  if (nextControls.sprayMode === 'open') {
    pressureTrimRate -= 2.5 * pzrResponseMult;
  } else if (
    nextControls.sprayMode === 'auto' &&
    prev.primaryPressure > autoTargetPressure + 1.2
  ) {
    pressureTrimRate -= clamp(
      (prev.primaryPressure - autoTargetPressure) * 0.38 * pzrResponseMult,
      0,
      1.6 * pzrResponseMult
    );
  }

  const tubeLeakBleed = faults.steamLineLeak
    ? -clamp((prev.primaryPressure - sgPressure) * 0.018, 0, 1.4)
    : 0;
  const blowoutSurgeScale = Math.max(1, (lim.rupturePressure - 155) / 73);
  const blowoutSurge = endingSequence === 'blowout' ? 8.2 * blowoutSurgeScale : 0;
  const thermalPull = (thermalExpansionPressure - prev.primaryPressure) * 0.055;
  const reliefThreshold = Math.max(236, lim.rupturePressure + 8);
  const reliefBleed =
    endingSequence === 'blowout'
      ? 0
      : prev.primaryPressure > reliefThreshold
      ? (prev.primaryPressure - reliefThreshold) * 1.1
      : 0;
  const dPressureDt =
    thermalPull + pressureTrimRate + tubeLeakBleed + blowoutSurge - reliefBleed;

  const primaryPressure = clamp(
    prev.primaryPressure + dPressureDt * dt,
    1.0,
    Math.max(260.0, lim.rupturePressure + 32)
  );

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

  if (!scramActive && endingSequence === null) {
    if (interlocks.highFluxArmed && thermalPower >= lim.scramPower) {
      scramActive = true;
      scramReason = `TWR-1 HIGH NEUTRON FLUX (${thermalPower.toFixed(1)}% >= ${lim.scramPower}%)`;
      scramTime = simTime;
      triggeredScramReason = scramReason;
      nextControls = { ...nextControls, targetRodInsertion: 100 };
    } else if (interlocks.highTempArmed && coreOutletTemp >= lim.scramTemp) {
      scramActive = true;
      scramReason = `TWR-1 HIGH CORE OUTLET TEMP (${coreOutletTemp.toFixed(1)}°C >= ${lim.scramTemp}°C)`;
      scramTime = simTime;
      triggeredScramReason = scramReason;
      nextControls = { ...nextControls, targetRodInsertion: 100 };
    } else if (interlocks.overpressureArmed && primaryPressure >= lim.scramPressure) {
      scramActive = true;
      scramReason = `TWR-1 PRIMARY OVERPRESSURE (${primaryPressure.toFixed(1)} bar >= ${lim.scramPressure} bar)`;
      scramTime = simTime;
      triggeredScramReason = scramReason;
      nextControls = { ...nextControls, targetRodInsertion: 100 };
    } else if (
      interlocks.lowFlowArmed &&
      effectiveFlowPct < SCRAM_THRESHOLDS.LOW_FLOW_SPEED &&
      thermalPower > SCRAM_THRESHOLDS.LOW_FLOW_MIN_POWER
    ) {
      scramActive = true;
      scramReason = `TWR-1 LOW COOLANT FLOW TRIP (${effectiveFlowPct.toFixed(1)}% < ${SCRAM_THRESHOLDS.LOW_FLOW_SPEED}%)`;
      scramTime = simTime;
      triggeredScramReason = scramReason;
      nextControls = { ...nextControls, targetRodInsertion: 100 };
    }
  }

  if (primaryPressure >= lim.rupturePressure) {
    coreFailed = true;
    failureKind = 'blowout';
    failureReason = `PRIMARY VESSEL & CONTAINMENT BLOWOUT (${primaryPressure.toFixed(1)} bar >= ${lim.rupturePressure} bar)`;
    failureTime = simTime;
    triggeredFailureReason = failureReason;
  } else if (coreOutletTemp >= lim.meltdownTemp) {
    coreFailed = true;
    failureKind = 'meltdown';
    failureReason = `FUEL CLADDING THERMAL MELTDOWN (${coreOutletTemp.toFixed(1)}°C >= ${lim.meltdownTemp}°C)`;
    failureTime = simTime;
    triggeredFailureReason = failureReason;
  }

  const activeMoeMWe = getMoeToleranceMWe(
    nextControls.gridDemand,
    moeTolerance,
    upgrades.moeGovernor
  );
  let moeInBandTime = prev.moeInBandTime;
  let moeOutOfBandTime = prev.moeOutOfBandTime;
  if (
    !coreFailed &&
    !scramActive &&
    !refuelingActive &&
    (thermalPower > 2 || electricalOutput > 2)
  ) {
    const inMoeBand =
      !faults.gridLoadRejection &&
      Math.abs(electricalOutput - nextControls.gridDemand) <= activeMoeMWe;
    if (inMoeBand) {
      moeInBandTime += dt;
    } else {
      moeOutOfBandTime += dt;
    }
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
      effectiveFlowPct,
      sgPressure,
      sgLevel,
      turbineValveActual,
      steamFlowPct: coreFailed ? 0 : steamFlowPct,
      turbineRpm,
      electricalOutput: coreFailed ? 0 : electricalOutput,
      xenonLevel,
      iodineLevel,
      coreFuel,
      moeInBandTime,
      moeOutOfBandTime,
      subcoolingMargin,
      powerTrend,
      tempTrend,
      pressureTrend,
      scramActive,
      scramReason,
      scramTime,
      coreFailed,
      failureKind,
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
  interlocks: SafetyInterlocks,
  limits: ReactorLimitsConfig = DEFAULT_REACTOR_LIMITS,
  upgrades: ReactorUpgrades = DEFAULT_REACTOR_UPGRADES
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

  const lim = deriveReactorLimits(limits, upgrades);
  const displayTemp = state.coreOutletTemp + state.sensorOutletTempOffset;
  const displayPressure = state.primaryPressure + state.sensorPressureOffset;

  const highFlux: AlarmSeverity =
    state.thermalPower >= lim.scramPower
      ? 'red'
      : state.thermalPower > lim.powerSafeMax ||
        (lim.powerMin > 0 && state.thermalPower < lim.powerMin)
      ? 'amber'
      : 'ok';

  const checkSubcooling = lim.scramTemp <= 365;
  const highTemp: AlarmSeverity =
    displayTemp >= lim.scramTemp ||
    (checkSubcooling && state.coreAvgTemp > 140 && state.subcoolingMargin < 5)
      ? 'red'
      : displayTemp > lim.tempSafeMax ||
        (lim.tempMin > 30 && displayTemp < lim.tempMin) ||
        (checkSubcooling && state.coreAvgTemp > 140 && state.subcoolingMargin < 14)
      ? 'amber'
      : 'ok';

  const lowPressWarn = Math.max(25, lim.pressureSafeMin - 15);
  const overpressure: AlarmSeverity =
    displayPressure >= lim.scramPressure
      ? 'red'
      : displayPressure > lim.pressureSafeMax ||
        (lim.pressureMin > 0 && displayPressure < lim.pressureMin) ||
        (state.coreAvgTemp > 260 && displayPressure < lowPressWarn)
      ? 'amber'
      : 'ok';

  const lowFlow: AlarmSeverity =
    state.effectiveFlowPct < 20 && state.thermalPower > 5
      ? 'red'
      : state.effectiveFlowPct < 60 && state.thermalPower > 15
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
