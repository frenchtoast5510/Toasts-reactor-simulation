import {
  ControlInputs,
  DEFAULT_REACTOR_UPGRADES,
  FaultState,
  GridLoadMode,
  MoeTolerancePreset,
  ReactorState,
  ReactorUpgrades,
  SafetyInterlocks,
  createNominalPreset,
} from './pwrPhysics';

export type CampaignShiftId =
  | 'shift-1'
  | 'shift-2'
  | 'shift-3'
  | 'shift-4'
  | 'shift-5'
  | 'shift-6'
  | 'shift-7'
  | 'shift-8'
  | 'shift-9'
  | 'shift-10';

export type UpgradeKey = keyof ReactorUpgrades;

export const CAMPAIGN_PASSKEY = 'Eli Rules!';

export interface CampaignShiftDefinition {
  id: CampaignShiftId;
  code: string;
  title: string;
  subtitle: string;
  objectiveSummary: string;
  difficulty: 'STARTER' | 'STANDARD' | 'ELEVATED' | 'HIGH' | 'EXTREME';
  initialGridDemand: number;
  startPowerPct: number;
  gridLoadMode: GridLoadMode;
  moePreset: MoeTolerancePreset;
  requiredInBandSec: number;
  requiredElapsedSec: number;
  requiredFaultsCleared: number;
  requireThermalBalance: boolean;
  timedTargetMWe: number | null;
  shiftDurationSec: number;
  startingFuelPct: number;
  minFuelPct: number;
  randomFaultRisk: number;
  faultPool: (keyof FaultState)[];
  basePayout: number;
  steadyBonusPer10s: number;
  faultRepairBonus: number;
  failurePenalty: number;
}

export interface UpgradeDefinition {
  key: UpgradeKey;
  name: string;
  shortLabel: string;
  category: 'LIMITS' | 'HANDLING' | 'EFFICIENCY';
  description: string;
  effectPerLevel: string;
  maxLevel: number;
  costs: [number, number, number, number];
}

export interface CampaignSaveData {
  credits: number;
  completedShifts: CampaignShiftId[];
  upgrades: ReactorUpgrades;
  lifetimeEarnings: number;
  lifetimePenalties: number;
  passkeyUnlocked: boolean;
  savedCoreFuel: number;
}

export type ActiveShiftStatus = 'running' | 'completed' | 'failed';

export interface ActiveCampaignShiftState {
  shiftId: CampaignShiftId;
  status: ActiveShiftStatus;
  elapsedSec: number;
  inBandSec: number;
  steadyPayoutBuckets: number;
  shiftCreditsEarned: number;
  shiftPenaltyApplied: number;
  faultsRepairedCount: number;
  faultsSpawnedCount: number;
  nextFaultCooldownSec: number;
  failureReason: string | null;
}

export const CAMPAIGN_STORAGE_KEY = 'twr1_campaign_save_v2';
const LEGACY_STORAGE_KEY = 'twr1_campaign_save_v1';

export const DEFAULT_CAMPAIGN_SAVE: CampaignSaveData = {
  credits: 300,
  completedShifts: [],
  upgrades: { ...DEFAULT_REACTOR_UPGRADES },
  lifetimeEarnings: 300,
  lifetimePenalties: 0,
  passkeyUnlocked: false,
  savedCoreFuel: 100.0,
};

export const CAMPAIGN_SHIFTS: CampaignShiftDefinition[] = [
  {
    id: 'shift-1',
    code: 'SHIFT 01',
    title: 'Baseline Grid Sync',
    subtitle:
      'Trim Unit TWR-1 cleanly to 800 MWe dispatch and hold electrical output inside the MOE band.',
    objectiveSummary: 'Hold 800 MWe in MOE for 35s',
    difficulty: 'STARTER',
    initialGridDemand: 800,
    startPowerPct: 86,
    gridLoadMode: 'manual',
    moePreset: 25,
    requiredInBandSec: 35,
    requiredElapsedSec: 35,
    requiredFaultsCleared: 0,
    requireThermalBalance: false,
    timedTargetMWe: null,
    shiftDurationSec: 120,
    startingFuelPct: 100,
    minFuelPct: 20,
    randomFaultRisk: 0,
    faultPool: [],
    basePayout: 450,
    steadyBonusPer10s: 35,
    faultRepairBonus: 120,
    failurePenalty: 120,
  },
  {
    id: 'shift-2',
    code: 'SHIFT 02',
    title: 'Morning Ramp Up',
    subtitle:
      'Raise reactor output from mid-load to match climbing morning regional utility demand inside MOE.',
    objectiveSummary: 'Ramp with grid & hold 45s in MOE',
    difficulty: 'STARTER',
    initialGridDemand: 650,
    startPowerPct: 55,
    gridLoadMode: 'ramp',
    moePreset: 25,
    requiredInBandSec: 45,
    requiredElapsedSec: 45,
    requiredFaultsCleared: 0,
    requireThermalBalance: false,
    timedTargetMWe: null,
    shiftDurationSec: 140,
    startingFuelPct: 96,
    minFuelPct: 20,
    randomFaultRisk: 0,
    faultPool: [],
    basePayout: 650,
    steadyBonusPer10s: 40,
    faultRepairBonus: 140,
    failurePenalty: 150,
  },
  {
    id: 'shift-3',
    code: 'SHIFT 03',
    title: 'Steady Watch',
    subtitle:
      'Maintain disciplined steady-state dispatch at 850 MWe with minimal drift across a sustained watch.',
    objectiveSummary: 'Run 60s total with 50s inside MOE',
    difficulty: 'STANDARD',
    initialGridDemand: 850,
    startPowerPct: 85,
    gridLoadMode: 'manual',
    moePreset: 25,
    requiredInBandSec: 50,
    requiredElapsedSec: 60,
    requiredFaultsCleared: 0,
    requireThermalBalance: false,
    timedTargetMWe: null,
    shiftDurationSec: 150,
    startingFuelPct: 92,
    minFuelPct: 20,
    randomFaultRisk: 0.008,
    faultPool: ['sensorDrift'],
    basePayout: 800,
    steadyBonusPer10s: 45,
    faultRepairBonus: 160,
    failurePenalty: 180,
  },
  {
    id: 'shift-4',
    code: 'SHIFT 04',
    title: 'Load Swings',
    subtitle:
      'Track rolling dynamic grid swings across the regional tie-line while keeping MWe inside MOE guidelines.',
    objectiveSummary: 'Hold 55s inside MOE under dynamic swings',
    difficulty: 'STANDARD',
    initialGridDemand: 750,
    startPowerPct: 78,
    gridLoadMode: 'dynamic',
    moePreset: 25,
    requiredInBandSec: 55,
    requiredElapsedSec: 55,
    requiredFaultsCleared: 0,
    requireThermalBalance: false,
    timedTargetMWe: null,
    shiftDurationSec: 165,
    startingFuelPct: 88,
    minFuelPct: 20,
    randomFaultRisk: 0.014,
    faultPool: ['sensorDrift', 'pumpCavitation'],
    basePayout: 1000,
    steadyBonusPer10s: 50,
    faultRepairBonus: 180,
    failurePenalty: 200,
  },
  {
    id: 'shift-5',
    code: 'SHIFT 05',
    title: 'Cooling & Pressure Balance',
    subtitle:
      'Keep Core Outlet Temp and Primary Pressure inside safe green bands while matching 875 MWe dispatch.',
    objectiveSummary: '55s in MOE with Temp & Press in Green',
    difficulty: 'ELEVATED',
    initialGridDemand: 875,
    startPowerPct: 88,
    gridLoadMode: 'manual',
    moePreset: 25,
    requiredInBandSec: 55,
    requiredElapsedSec: 55,
    requiredFaultsCleared: 0,
    requireThermalBalance: true,
    timedTargetMWe: null,
    shiftDurationSec: 165,
    startingFuelPct: 84,
    minFuelPct: 20,
    randomFaultRisk: 0.016,
    faultPool: ['pressurizerFault', 'pumpCavitation'],
    basePayout: 1150,
    steadyBonusPer10s: 55,
    faultRepairBonus: 200,
    failurePenalty: 220,
  },
  {
    id: 'shift-6',
    code: 'SHIFT 06',
    title: 'Unplanned Fault Response',
    subtitle:
      'Detect and clear an unexpected plant fault organically without tripping SCRAM while holding safe output.',
    objectiveSummary: 'Clear 1+ organic fault & hold 50s in MOE',
    difficulty: 'ELEVATED',
    initialGridDemand: 850,
    startPowerPct: 85,
    gridLoadMode: 'dynamic',
    moePreset: 25,
    requiredInBandSec: 50,
    requiredElapsedSec: 55,
    requiredFaultsCleared: 1,
    requireThermalBalance: false,
    timedTargetMWe: null,
    shiftDurationSec: 180,
    startingFuelPct: 80,
    minFuelPct: 18,
    randomFaultRisk: 0.032,
    faultPool: ['sensorDrift', 'pumpCavitation', 'pressurizerFault', 'condenserVacuumDegradation'],
    basePayout: 1350,
    steadyBonusPer10s: 60,
    faultRepairBonus: 240,
    failurePenalty: 250,
  },
  {
    id: 'shift-7',
    code: 'SHIFT 07',
    title: 'Timed Grid Spike',
    subtitle:
      'Emergency peak call: hit and hold 925 MWe within MOE before the strict 115-second dispatch window closes.',
    objectiveSummary: 'Hold 925 MWe in MOE for 35s before 1:55',
    difficulty: 'HIGH',
    initialGridDemand: 925,
    startPowerPct: 76,
    gridLoadMode: 'manual',
    moePreset: 25,
    requiredInBandSec: 35,
    requiredElapsedSec: 35,
    requiredFaultsCleared: 0,
    requireThermalBalance: false,
    timedTargetMWe: 925,
    shiftDurationSec: 115,
    startingFuelPct: 76,
    minFuelPct: 18,
    randomFaultRisk: 0.018,
    faultPool: ['sensorDrift', 'pressurizerFault'],
    basePayout: 1550,
    steadyBonusPer10s: 65,
    faultRepairBonus: 250,
    failurePenalty: 280,
  },
  {
    id: 'shift-8',
    code: 'SHIFT 08',
    title: 'Fuel Conservation Run',
    subtitle:
      'Operate a depleted mid-cycle core cleanly, preserving fuel readiness or executing a fast refuel pit stop.',
    objectiveSummary: 'Hold 55s in MOE & finish >= 25% Fuel',
    difficulty: 'HIGH',
    initialGridDemand: 825,
    startPowerPct: 82,
    gridLoadMode: 'dynamic',
    moePreset: 25,
    requiredInBandSec: 55,
    requiredElapsedSec: 55,
    requiredFaultsCleared: 0,
    requireThermalBalance: false,
    timedTargetMWe: null,
    shiftDurationSec: 190,
    startingFuelPct: 38,
    minFuelPct: 25,
    randomFaultRisk: 0.016,
    faultPool: ['sensorDrift', 'pumpCavitation'],
    basePayout: 1750,
    steadyBonusPer10s: 70,
    faultRepairBonus: 260,
    failurePenalty: 300,
  },
  {
    id: 'shift-9',
    code: 'SHIFT 09',
    title: 'Multi-Fault Shift',
    subtitle:
      'Respond to successive unexpected plant faults under dynamic grid load without triggering cascading trips.',
    objectiveSummary: 'Clear 2+ organic faults & hold 65s in MOE',
    difficulty: 'EXTREME',
    initialGridDemand: 900,
    startPowerPct: 90,
    gridLoadMode: 'dynamic',
    moePreset: 25,
    requiredInBandSec: 65,
    requiredElapsedSec: 70,
    requiredFaultsCleared: 2,
    requireThermalBalance: false,
    timedTargetMWe: null,
    shiftDurationSec: 215,
    startingFuelPct: 72,
    minFuelPct: 18,
    randomFaultRisk: 0.042,
    faultPool: [
      'pumpCavitation',
      'steamLineLeak',
      'controlRodStuck',
      'condenserVacuumDegradation',
      'pressurizerFault',
      'sensorDrift',
    ],
    basePayout: 2100,
    steadyBonusPer10s: 80,
    faultRepairBonus: 300,
    failurePenalty: 350,
  },
  {
    id: 'shift-10',
    code: 'SHIFT 10',
    title: '1 GW Peak Endurance',
    subtitle:
      'Sustained maximum-output contract at 1000 MWe (1.00 GW) under tight MOE rules, thermal balance, and live faults.',
    objectiveSummary: 'Hold 1000 MWe in MOE 70s & run 85s total',
    difficulty: 'EXTREME',
    initialGridDemand: 1000,
    startPowerPct: 96,
    gridLoadMode: 'manual',
    moePreset: 10,
    requiredInBandSec: 70,
    requiredElapsedSec: 85,
    requiredFaultsCleared: 1,
    requireThermalBalance: true,
    timedTargetMWe: 1000,
    shiftDurationSec: 240,
    startingFuelPct: 68,
    minFuelPct: 15,
    randomFaultRisk: 0.036,
    faultPool: [
      'steamLineLeak',
      'condenserVacuumDegradation',
      'pressurizerFault',
      'pumpCavitation',
      'controlRodStuck',
    ],
    basePayout: 2800,
    steadyBonusPer10s: 95,
    faultRepairBonus: 360,
    failurePenalty: 400,
  },
];

export const REACTOR_UPGRADES: UpgradeDefinition[] = [
  {
    key: 'thermalPowerCap',
    name: 'Thermal Power Cap Boost',
    shortLabel: 'PWR CAP',
    category: 'LIMITS',
    description: 'Upgrades core neutron flux headroom and raises allowed thermal power ceiling well above 100%.',
    effectPerLevel: '+25% max thermal power & SCRAM ceiling per tier',
    maxLevel: 4,
    costs: [450, 850, 1400, 2100],
  },
  {
    key: 'coreTempCeiling',
    name: 'Core Temp Safety Ceiling',
    shortLabel: 'TEMP CAP',
    category: 'LIMITS',
    description: 'High-temp ceramic cladding raises safe core outlet temperature ceiling and meltdown margin.',
    effectPerLevel: '+22°C safe temp ceiling & meltdown margin per tier',
    maxLevel: 4,
    costs: [450, 850, 1400, 2100],
  },
  {
    key: 'primaryPressureRating',
    name: 'Primary Pressure Rating',
    shortLabel: 'BAR CAP',
    category: 'LIMITS',
    description: 'Reinforced forged vessel wall increases safe primary loop pressure ceiling and blowout rating.',
    effectPerLevel: '+16 bar pressure ceiling & relief margin per tier',
    maxLevel: 4,
    costs: [450, 850, 1400, 2100],
  },
  {
    key: 'turbineOutputBoost',
    name: 'Turbine & Generator Output',
    shortLabel: 'GEN MAX',
    category: 'LIMITS',
    description: 'Rewound stator and high-efficiency blades raise maximum electrical output headroom past 1.00 GW.',
    effectPerLevel: '+125 MWe generator cap & +4% turbine eff per tier',
    maxLevel: 4,
    costs: [550, 1050, 1650, 2400],
  },
  {
    key: 'crdDrive',
    name: 'Control Rod Drive Speed',
    shortLabel: 'CRD',
    category: 'HANDLING',
    description: 'High-torque stepping actuators accelerate control rod movement and crisp power trimming.',
    effectPerLevel: '+25% control rod drive speed per tier',
    maxLevel: 4,
    costs: [350, 650, 1050, 1600],
  },
  {
    key: 'rcpCooling',
    name: 'Primary Coolant Pump Efficiency',
    shortLabel: 'RCP',
    category: 'HANDLING',
    description: 'Improved hydraulic impellers increase cooling heat transfer per pump speed and spool response.',
    effectPerLevel: '+10% heat removal & +20% pump response per tier',
    maxLevel: 4,
    costs: [400, 750, 1200, 1800],
  },
  {
    key: 'pressurizerControl',
    name: 'Pressure Relief & Heater Array',
    shortLabel: 'PZR',
    category: 'HANDLING',
    description: 'High-capacity heaters and proportional Pressure Relief valves stabilize primary pressure rapidly.',
    effectPerLevel: '+25% pressure stabilization speed per tier',
    maxLevel: 4,
    costs: [350, 650, 1050, 1600],
  },
  {
    key: 'moeGovernor',
    name: 'MOE Precision Tuner',
    shortLabel: 'MOE',
    category: 'EFFICIENCY',
    description: 'Active tie-line frequency filtering widens the allowable +/- MWe MOE target band on all contracts.',
    effectPerLevel: '+10 MWe MOE band width per tier',
    maxLevel: 4,
    costs: [450, 850, 1350, 2000],
  },
  {
    key: 'fuelEfficiency',
    name: 'Fuel Burnup Optimizer',
    shortLabel: 'FUEL',
    category: 'EFFICIENCY',
    description: 'Enriched burnable-poison assemblies reduce fuel consumption rate and protect low-fuel reactivity.',
    effectPerLevel: '-15% core fuel burnup rate per tier',
    maxLevel: 4,
    costs: [400, 800, 1300, 1950],
  },
  {
    key: 'faultDampener',
    name: 'Fault Dampener & Auto-Match',
    shortLabel: 'DAMPEN',
    category: 'EFFICIENCY',
    description: 'Predictive diagnostics lower random fault frequency and accelerate turbine governor Auto-Match lock.',
    effectPerLevel: '-20% random fault rate & +25% governor speed',
    maxLevel: 4,
    costs: [450, 900, 1450, 2150],
  },
];

export function getShiftById(id: CampaignShiftId): CampaignShiftDefinition {
  return CAMPAIGN_SHIFTS.find((s) => s.id === id) ?? CAMPAIGN_SHIFTS[0];
}

export function getNextShiftId(id: CampaignShiftId): CampaignShiftId | null {
  const idx = CAMPAIGN_SHIFTS.findIndex((s) => s.id === id);
  if (idx < 0 || idx >= CAMPAIGN_SHIFTS.length - 1) return null;
  return CAMPAIGN_SHIFTS[idx + 1].id;
}

export function createInitialActiveShift(shiftId: CampaignShiftId): ActiveCampaignShiftState {
  return {
    shiftId,
    status: 'running',
    elapsedSec: 0,
    inBandSec: 0,
    steadyPayoutBuckets: 0,
    shiftCreditsEarned: 0,
    shiftPenaltyApplied: 0,
    faultsRepairedCount: 0,
    faultsSpawnedCount: 0,
    nextFaultCooldownSec: 18,
    failureReason: null,
  };
}

export function createCampaignShiftPreset(
  shift: CampaignShiftDefinition,
  upgrades: ReactorUpgrades = DEFAULT_REACTOR_UPGRADES
): {
  state: ReactorState;
  controls: ControlInputs;
  faults: FaultState;
  interlocks: SafetyInterlocks;
} {
  const base = createNominalPreset();
  const pwr = shift.startPowerPct;
  const turbineEff = 1 + upgrades.turbineOutputBoost * 0.04;
  const maxMWe = 1000 + upgrades.turbineOutputBoost * 125;
  const startMWe = Math.min(maxMWe, Math.round(pwr * 10 * turbineEff));
  const eqValve =
    Math.round(Math.min(100, Math.max(10, (pwr / 100) * 74.1)) * 10) / 10;
  const eqRod =
    Math.round(Math.max(12, Math.min(68, 32.0 + (100 - pwr) * 0.25)) * 10) / 10;
  const deltaT = 35.0 * (pwr / 100);
  const avgT = 290 + (pwr / 100) * 17.5;
  const inletT = Math.max(255, avgT - deltaT / 2);
  const outletT = avgT + deltaT / 2;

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
      turbineValveActual: eqValve,
      steamFlowPct: pwr,
      electricalOutput: startMWe,
      coreFuel: shift.startingFuelPct,
      moeInBandTime: 0,
      moeOutOfBandTime: 0,
    },
    controls: {
      ...base.controls,
      targetRodInsertion: eqRod,
      turbineValve: eqValve,
      gridDemand: shift.initialGridDemand,
      gridLoadMode: shift.gridLoadMode,
    },
  };
}

export function loadCampaignSave(): CampaignSaveData {
  if (typeof window === 'undefined') return DEFAULT_CAMPAIGN_SAVE;
  try {
    const raw =
      window.localStorage.getItem(CAMPAIGN_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return DEFAULT_CAMPAIGN_SAVE;
    const parsed = JSON.parse(raw) as Partial<CampaignSaveData>;
    const validIds = new Set(CAMPAIGN_SHIFTS.map((s) => s.id));
    const completedShifts = Array.isArray(parsed.completedShifts)
      ? parsed.completedShifts.filter((id): id is CampaignShiftId =>
          validIds.has(id as CampaignShiftId)
        )
      : [];
    const up = (parsed.upgrades ?? {}) as Partial<ReactorUpgrades>;
    const clampLvl = (n: unknown) =>
      typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(4, Math.round(n))) : 0;

    return {
      credits:
        typeof parsed.credits === 'number' && Number.isFinite(parsed.credits)
          ? Math.max(0, Math.round(parsed.credits))
          : DEFAULT_CAMPAIGN_SAVE.credits,
      completedShifts,
      upgrades: {
        thermalPowerCap: clampLvl(up.thermalPowerCap),
        coreTempCeiling: clampLvl(up.coreTempCeiling),
        primaryPressureRating: clampLvl(up.primaryPressureRating),
        turbineOutputBoost: clampLvl(up.turbineOutputBoost),
        crdDrive: clampLvl(up.crdDrive),
        rcpCooling: clampLvl(up.rcpCooling),
        pressurizerControl: clampLvl(up.pressurizerControl),
        moeGovernor: clampLvl(up.moeGovernor),
        fuelEfficiency: clampLvl(up.fuelEfficiency),
        faultDampener: clampLvl(up.faultDampener),
      },
      lifetimeEarnings:
        typeof parsed.lifetimeEarnings === 'number' && Number.isFinite(parsed.lifetimeEarnings)
          ? Math.max(0, Math.round(parsed.lifetimeEarnings))
          : DEFAULT_CAMPAIGN_SAVE.lifetimeEarnings,
      lifetimePenalties:
        typeof parsed.lifetimePenalties === 'number' && Number.isFinite(parsed.lifetimePenalties)
          ? Math.max(0, Math.round(parsed.lifetimePenalties))
          : 0,
      passkeyUnlocked: Boolean(parsed.passkeyUnlocked),
      savedCoreFuel:
        typeof parsed.savedCoreFuel === 'number' && Number.isFinite(parsed.savedCoreFuel)
          ? Math.max(0, Math.min(100, parsed.savedCoreFuel))
          : 100.0,
    };
  } catch {
    return DEFAULT_CAMPAIGN_SAVE;
  }
}

export function persistCampaignSave(save: CampaignSaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(save));
  } catch {
    return;
  }
}

export function clearCampaignCache(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CAMPAIGN_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    return;
  }
}
