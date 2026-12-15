import React, { useEffect, useState } from 'react';
import {
  X,
  Wrench,
  ScrollText,
  SlidersHorizontal,
  RotateCcw,
  PowerOff,
  Gauge,
  Keyboard,
  Flame,
  AlertOctagon,
  XCircle,
  Waves,
  Volume2,
  VolumeX,
  Monitor,
  Target,
  Fuel,
  CheckCircle2,
  Lock,
  Briefcase,
  Coins,
  Zap,
  Plus,
  Snowflake,
  KeyRound,
  Award,
} from 'lucide-react';
import {
  ControlInputs,
  DerivedReactorLimits,
  EndingSequence,
  FaultState,
  LogEntry,
  MoeTolerancePreset,
  ReactorLimitsConfig,
  ReactorState,
  RefuelStage,
  checkRefuelReadiness,
  formatMoeToleranceLabel,
  formatSimClock,
  getMoeToleranceMWe,
} from '../simulation/pwrPhysics';
import {
  ActiveCampaignShiftState,
  CAMPAIGN_SHIFTS,
  CampaignSaveData,
  CampaignShiftId,
  REACTOR_UPGRADES,
  UpgradeKey,
} from '../simulation/campaign';
import { DeviceLayout, LayoutPreference } from '../utils/deviceLayout';
import { OperatorQuickGuide } from './OperatorQuickGuide';

export type UtilitiesTab = 'career' | 'faults' | 'endings' | 'logs' | 'presets';

interface UtilitiesDrawerProps {
  open: boolean;
  isCampaignMode: boolean;
  activeTab: UtilitiesTab;
  onSelectTab: (tab: UtilitiesTab) => void;
  onClose: () => void;
  state: ReactorState;
  controls: ControlInputs;
  faults: FaultState;
  limits: ReactorLimitsConfig;
  derivedLimits: DerivedReactorLimits;
  onChangeLimits: (next: ReactorLimitsConfig) => void;
  onResetLimits: () => void;
  moeTolerance: MoeTolerancePreset;
  onChangeMoeTolerance: (preset: MoeTolerancePreset) => void;
  refuelStage: RefuelStage;
  refuelProgress: number;
  prepForRefuel: boolean;
  onTogglePrepForRefuel: () => void;
  onStartRefuel: () => void;
  ambientHumMuted: boolean;
  onToggleAmbientHum: () => void;
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onChangeVolume: (vol: number) => void;
  endingSequence: EndingSequence;
  onTriggerEndingSequence: (seq: Exclude<EndingSequence, null>) => void;
  onCancelEndingSequence: () => void;
  onToggleFault: (key: keyof FaultState) => void;
  onClearAllFaults: () => void;
  logs: LogEntry[];
  onResetNominal: () => void;
  onResetHotStandby: () => void;
  onResetDeadReactor: () => void;
  deviceLayout: DeviceLayout;
  detectedLayout: DeviceLayout;
  layoutPreference: LayoutPreference;
  onChangeLayoutPreference: (pref: LayoutPreference) => void;
  campaignSave: CampaignSaveData;
  activeShiftState: ActiveCampaignShiftState | null;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onGrantTestCredits: (amount: number) => void;
  onEmergencyGrant: () => void;
  onRedeemPasskey: (input: string) => boolean;
  onResetCampaignProgress: () => void;
  onStartCampaignShift: (shiftId: CampaignShiftId) => void;
}

interface LimitNumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onCommit: (next: number) => void;
}

const LimitNumberField: React.FC<LimitNumberFieldProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onCommit,
}) => {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commitDraft = () => {
    const parsed = Number(draft);
    if (Number.isNaN(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.max(min, Math.min(max, Math.round(parsed)));
    setDraft(String(clamped));
    onCommit(clamped);
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-1 text-[10px]">
        <span className="text-slate-400">{label}</span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={min}
            max={max}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft();
              }
            }}
            aria-label={label}
            className="w-16 px-1.5 py-0.5 bg-[#0D131C] border border-slate-700 rounded-[2px] text-white text-right font-mono text-[11px]"
          />
          <span className="text-slate-400">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.max(min, Math.min(max, value))}
        onChange={(e) => {
          const next = Number(e.target.value);
          setDraft(String(next));
          onCommit(next);
        }}
        className="pwr-slider w-full"
        aria-label={`${label} slider`}
      />
    </div>
  );
};

const REFUEL_STEPS: { id: Exclude<RefuelStage, null>; label: string }[] = [
  { id: 'unlatch', label: '1. Vessel Unlatch' },
  { id: 'extract', label: '2. Spent Fuel Swap' },
  { id: 'load', label: '3. Fresh Core Load' },
  { id: 'refill', label: '4. Coolant Refill' },
];

export const UtilitiesDrawer: React.FC<UtilitiesDrawerProps> = ({
  open,
  isCampaignMode,
  activeTab,
  onSelectTab,
  onClose,
  state,
  controls,
  faults,
  limits,
  derivedLimits,
  onChangeLimits,
  onResetLimits,
  moeTolerance,
  onChangeMoeTolerance,
  refuelStage,
  refuelProgress,
  prepForRefuel,
  onTogglePrepForRefuel,
  onStartRefuel,
  ambientHumMuted,
  onToggleAmbientHum,
  muted,
  volume,
  onToggleMute,
  onChangeVolume,
  endingSequence,
  onTriggerEndingSequence,
  onCancelEndingSequence,
  onToggleFault,
  onClearAllFaults,
  logs,
  onResetNominal,
  onResetHotStandby,
  onResetDeadReactor,
  deviceLayout,
  detectedLayout,
  layoutPreference,
  onChangeLayoutPreference,
  campaignSave,
  activeShiftState,
  onBuyUpgrade,
  onGrantTestCredits,
  onEmergencyGrant,
  onRedeemPasskey,
  onResetCampaignProgress,
  onStartCampaignShift,
}) => {
  const [passkeyDraft, setPasskeyDraft] = useState('');
  const [passkeyStatus, setPasskeyStatus] = useState<'idle' | 'ok' | 'invalid'>('idle');

  useEffect(() => {
    if (open) {
      setPasskeyStatus('idle');
    }
  }, [open]);

  if (!open) return null;

  const effectiveTab: UtilitiesTab =
    isCampaignMode && (activeTab === 'faults' || activeTab === 'endings')
      ? 'career'
      : activeTab;

  const isTouch = deviceLayout === 'mobile' || deviceLayout === 'tablet';
  const hasAnyFault = Object.values(faults).some(Boolean);
  const readiness = checkRefuelReadiness(state);
  const refuelActive = refuelStage !== null;
  const activeStageIdx = refuelStage
    ? REFUEL_STEPS.findIndex((s) => s.id === refuelStage)
    : -1;

  const activeMoeMWe = getMoeToleranceMWe(
    controls.gridDemand,
    moeTolerance,
    campaignSave.upgrades.moeGovernor
  );
  const moeBandMin = Math.max(0, controls.gridDemand - activeMoeMWe);
  const moeBandMax = Math.min(derivedLimits.maxGridDemand, controls.gridDemand + activeMoeMWe);
  const moeInBand =
    !state.coreFailed &&
    !faults.gridLoadRejection &&
    Math.abs(state.electricalOutput - controls.gridDemand) <= activeMoeMWe;
  const totalMoeTime = state.moeInBandTime + state.moeOutOfBandTime;
  const moeInBandPct =
    totalMoeTime > 0.5 ? Math.round((state.moeInBandTime / totalMoeTime) * 100) : 100;

  const moeOptions: MoeTolerancePreset[] = [10, 25, 50, 100, 'pct2_5'];

  const layoutOptions: { id: LayoutPreference; label: string }[] = [
    { id: 'auto', label: 'AUTO' },
    { id: 'mobile', label: 'MOBILE' },
    { id: 'tablet', label: 'TABLET' },
    { id: 'pc', label: 'PC' },
    { id: 'tv', label: 'TV' },
  ];

  const faultConfigs: {
    key: keyof FaultState;
    label: string;
    detail: string;
    active: boolean;
  }[] = [
    {
      key: 'pumpTrip',
      label: 'Primary Coolant Pump Trip',
      detail: 'Trips primary reactor coolant pump, coasting flow down to natural circulation.',
      active: faults.pumpTrip,
    },
    {
      key: 'pumpCavitation',
      label: 'Primary Pump Seal / Cavitation Fault',
      detail: 'Degrades pump hydraulic head with unstable oscillating flow and elevated core delta-T.',
      active: faults.pumpCavitation,
    },
    {
      key: 'steamLineLeak',
      label: 'Steam Generator Tube / Steam Leak',
      detail: 'Couples primary pressure bleed into the secondary header with rapid SG level and pressure loss.',
      active: faults.steamLineLeak,
    },
    {
      key: 'controlRodStuck',
      label: 'Control Rod Drive (CRD) Jam',
      detail: 'Locks control rod bank motor drive; emergency gravity SCRAM drop remains operational.',
      active: faults.controlRodStuck,
    },
    {
      key: 'condenserVacuumDegradation',
      label: 'Feedwater / Condenser Vacuum Degradation',
      detail: 'Starves SG feedwater makeup and halves condenser heat sink efficiency.',
      active: faults.condenserVacuumDegradation,
    },
    {
      key: 'pressurizerFault',
      label: 'Pressurizer Heater Failure / Stuck Pressure Relief',
      detail: 'Disables pressurizer heating and opens continuous depressurizing pressure relief leak.',
      active: faults.pressurizerFault,
    },
    {
      key: 'gridLoadRejection',
      label: 'Grid Tie / Load Rejection Transient',
      detail: 'Trips main generator grid breaker, dropping MWe to zero and overspeeding turbine.',
      active: faults.gridLoadRejection,
    },
    {
      key: 'sensorDrift',
      label: 'Primary Sensor Instrumentation Drift',
      detail: 'Injects measurement drift onto displayed core outlet temperature and pressure gauges.',
      active: faults.sensorDrift,
    },
  ];

  const canStartRefuel = readiness.canRefuel && !refuelActive && state.coreFuel < 99.95;
  const fuelLow = state.coreFuel < 35;

  const handlePasskeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onRedeemPasskey(passkeyDraft);
    setPasskeyStatus(ok ? 'ok' : 'invalid');
    if (ok) {
      setPasskeyDraft('');
    }
  };

  const renderRefuelCard = () => (
    <div
      className={`border rounded-[2px] p-3 space-y-2.5 ${
        fuelLow
          ? 'bg-amber-950/25 border-amber-400/80'
          : 'bg-[#080C12] border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
          <Fuel className="w-3.5 h-3.5" />
          <span>CORE FUEL &amp; REFUELING</span>
        </span>
        <span
          className={`text-xs font-mono font-bold tabular-nums ${
            state.coreFuel < 15
              ? 'text-rose-400'
              : state.coreFuel < 35
              ? 'text-amber-300'
              : 'text-emerald-300'
          }`}
        >
          {state.coreFuel.toFixed(1)}% REMAINING
        </span>
      </div>

      <div className="space-y-1">
        <div className="h-2.5 w-full bg-slate-900 border border-slate-700 rounded-[1px] overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              state.coreFuel < 15
                ? 'bg-rose-500'
                : state.coreFuel < 35
                ? 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
            style={{ width: `${Math.max(0, Math.min(100, state.coreFuel))}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span>
            Status:{' '}
            {state.coreFuel <= 0.1
              ? 'DEPLETED'
              : state.coreFuel < 35
              ? 'LOW FUEL (REFUEL RECOMMENDED)'
              : 'NOMINAL BURNUP'}
          </span>
          <span>Xenon-135: {state.xenonLevel.toFixed(1)}%</span>
        </div>
      </div>

      <div className="space-y-1 text-[11px] font-mono">
        <div className="text-[10px] uppercase tracking-wider text-slate-400">
          Refueling Checklist (3 Conditions)
        </div>
        {[
          {
            label: 'Thermal Power <= 15%',
            live: `${state.thermalPower.toFixed(1)}%`,
            ok: readiness.powerZero,
          },
          {
            label: 'Control Rods >= 60% Inserted',
            live: `${state.rodInsertion.toFixed(1)}%`,
            ok: readiness.rodsInserted,
          },
          {
            label: 'Core Outlet Temp < 180°C',
            live: `${state.coreOutletTemp.toFixed(1)}°C`,
            ok: readiness.tempSafe,
          },
        ].map((cond) => (
          <div
            key={cond.label}
            className={`px-2 py-1 border rounded-[2px] flex items-center justify-between gap-2 ${
              cond.ok
                ? 'bg-emerald-950/35 border-emerald-600/80 text-emerald-200'
                : 'bg-[#0D131C] border-amber-700/50 text-amber-100'
            }`}
          >
            <span className="flex items-center gap-1.5 min-w-0 truncate">
              {cond.ok ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              )}
              <span className="truncate">{cond.label}</span>
            </span>
            <span className="tabular-nums shrink-0 font-semibold">
              {cond.live} · {cond.ok ? 'OK' : 'WAIT'}
            </span>
          </div>
        ))}
      </div>

      {refuelActive && (
        <div className="bg-[#071019] border border-cyan-500/70 rounded-[2px] p-2.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono font-bold text-cyan-200">
            <span>REFUELING CORE (3.6s)</span>
            <span>{Math.round(refuelProgress)}%</span>
          </div>
          <div className="h-2 w-full bg-slate-900 border border-slate-700 rounded-[1px] overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all duration-100"
              style={{ width: `${Math.max(0, Math.min(100, refuelProgress))}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px] font-mono">
            {REFUEL_STEPS.map((st, idx) => (
              <div
                key={st.id}
                className={`px-2 py-1 rounded-[2px] border ${
                  idx < activeStageIdx
                    ? 'bg-emerald-950/40 border-emerald-500/70 text-emerald-200'
                    : idx === activeStageIdx
                    ? 'bg-cyan-950/60 border-cyan-400 text-cyan-100 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                {st.label}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={state.coreFailed || refuelActive || readiness.canRefuel || state.coreFuel >= 99.95}
          onClick={onTogglePrepForRefuel}
          className={`min-h-[44px] py-2 px-2.5 text-[11px] font-mono font-bold uppercase tracking-wide border rounded-[2px] flex items-center justify-center gap-1.5 transition-colors ${
            prepForRefuel
              ? 'bg-cyan-600/35 hover:bg-cyan-600/45 border-cyan-300 text-white cursor-pointer'
              : !state.coreFailed && !refuelActive && !readiness.canRefuel && state.coreFuel < 99.95
              ? 'bg-[#121C29] hover:bg-[#19283A] border-cyan-500/80 text-cyan-200 cursor-pointer'
              : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          <Snowflake className="w-3.5 h-3.5 shrink-0" />
          <span>{prepForRefuel ? 'STOP PREP' : 'PREP FOR REFUEL'}</span>
        </button>

        <button
          type="button"
          disabled={!canStartRefuel}
          onClick={onStartRefuel}
          className={`min-h-[44px] py-2 px-2.5 text-[11px] font-mono font-bold uppercase tracking-wide border rounded-[2px] flex items-center justify-center gap-1.5 transition-all ${
            canStartRefuel
              ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white cursor-pointer'
              : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
          }`}
        >
          <Fuel className="w-3.5 h-3.5 shrink-0" />
          <span>
            {refuelActive
              ? 'REFUELING...'
              : state.coreFuel >= 99.95
              ? 'FUEL FULL'
              : readiness.canRefuel
              ? 'REFUEL CORE'
              : 'REFUEL (LOCKED)'}
          </span>
        </button>
      </div>
    </div>
  );

  const upgradeCategories: { id: 'LIMITS' | 'HANDLING' | 'EFFICIENCY'; label: string }[] = [
    { id: 'LIMITS', label: 'Operating Limit & Output Boosts' },
    { id: 'HANDLING', label: 'Control & Stabilization Systems' },
    { id: 'EFFICIENCY', label: 'MOE, Fuel & Fault Protection' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="TWR-1 Utilities, Career Upgrades, Refueling, and Event Log"
    >
      <div className="flex-1" onClick={onClose} />

      <aside className="w-full max-w-md bg-[#0B1017] border-l border-slate-700 h-[100dvh] flex flex-col shadow-2xl">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              {isCampaignMode ? 'TWR-1 Career & Maintenance' : 'TWR-1 Utilities & Endings'}
            </h2>
            <p className="text-xs font-mono text-slate-300">
              {isCampaignMode
                ? 'Campaign Mode · Manual Operations Only'
                : 'Arcade Mode · Full Sandbox Configuration'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close utilities drawer"
            className="min-h-[44px] min-w-[44px] p-2 bg-[#121A24] hover:bg-[#1B2636] border border-slate-700 rounded-[2px] text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`grid ${
            isCampaignMode ? 'grid-cols-3' : 'grid-cols-5'
          } border-b border-slate-800 bg-[#070A0F] p-1 gap-1 shrink-0`}
        >
          <button
            type="button"
            onClick={() => onSelectTab('career')}
            className={`min-h-[44px] flex items-center justify-center gap-1 px-1 py-2 text-[10px] font-mono font-semibold rounded-[2px] transition-colors cursor-pointer ${
              effectiveTab === 'career'
                ? 'bg-emerald-950/60 text-emerald-200 border border-emerald-500/80'
                : 'text-emerald-300/90 hover:text-emerald-100 border border-transparent'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Career</span>
          </button>

          {!isCampaignMode && (
            <button
              type="button"
              onClick={() => onSelectTab('faults')}
              className={`min-h-[44px] flex items-center justify-center gap-1 px-1 py-2 text-[10px] font-mono font-semibold rounded-[2px] transition-colors cursor-pointer ${
                effectiveTab === 'faults'
                  ? 'bg-[#121A24] text-cyan-300 border border-slate-700'
                  : 'text-slate-300 hover:text-white border border-transparent'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Faults</span>
            </button>
          )}

          {!isCampaignMode && (
            <button
              type="button"
              onClick={() => onSelectTab('endings')}
              className={`min-h-[44px] flex items-center justify-center gap-1 px-1 py-2 text-[10px] font-mono font-semibold rounded-[2px] transition-colors cursor-pointer ${
                effectiveTab === 'endings'
                  ? 'bg-rose-950/70 text-rose-200 border border-rose-500/80'
                  : 'text-rose-300 hover:text-rose-100 border border-transparent'
              }`}
            >
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Endings</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectTab('logs')}
            className={`min-h-[44px] flex items-center justify-center gap-1 px-1 py-2 text-[10px] font-mono font-semibold rounded-[2px] transition-colors cursor-pointer ${
              effectiveTab === 'logs'
                ? 'bg-[#121A24] text-cyan-300 border border-slate-700'
                : 'text-slate-300 hover:text-white border border-transparent'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Log</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('presets')}
            className={`min-h-[44px] flex items-center justify-center gap-1 px-1 py-2 text-[10px] font-mono font-semibold rounded-[2px] transition-colors cursor-pointer ${
              effectiveTab === 'presets'
                ? 'bg-[#121A24] text-cyan-300 border border-slate-700'
                : 'text-slate-300 hover:text-white border border-transparent'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Config</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
          {effectiveTab === 'career' && (
            <div className="space-y-4">
              <div className="bg-[#080C12] border border-emerald-700/70 rounded-[2px] p-3 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Operator Credits Balance
                    </div>
                    <div className="text-2xl font-mono font-bold tabular-nums text-amber-300 flex items-center gap-1.5 mt-0.5">
                      <Coins className="w-5 h-5 text-amber-400 shrink-0" />
                      <span>{campaignSave.credits.toLocaleString()} Cr</span>
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-mono tabular-nums text-slate-300">
                    <div>{campaignSave.completedShifts.length}/10 Shifts Cleared</div>
                    <div className="text-emerald-300">
                      Earned: +{campaignSave.lifetimeEarnings.toLocaleString()} Cr
                    </div>
                    {campaignSave.lifetimePenalties > 0 && (
                      <div className="text-rose-400">
                        Penalties: -{campaignSave.lifetimePenalties.toLocaleString()} Cr
                      </div>
                    )}
                  </div>
                </div>

                {campaignSave.passkeyUnlocked ? (
                  <div className="px-2 py-1.5 bg-amber-950/40 border border-amber-500/70 rounded-[2px] flex items-center gap-1.5 text-[10px] font-mono font-bold text-amber-200">
                    <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>ELI RULES! MASTER OPERATOR · +15% PAYOUT BONUS ACTIVE</span>
                  </div>
                ) : (
                  <form
                    onSubmit={handlePasskeySubmit}
                    className="pt-2 border-t border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <input
                        type="text"
                        value={passkeyDraft}
                        onChange={(e) => {
                          setPasskeyDraft(e.target.value);
                          if (passkeyStatus !== 'idle') setPasskeyStatus('idle');
                        }}
                        placeholder="Campaign Passkey..."
                        aria-label="Campaign Passkey"
                        className="flex-1 min-h-[36px] px-2 py-1 bg-[#0D131C] border border-slate-700 focus:border-cyan-400 outline-none rounded-[2px] text-[11px] font-mono text-white placeholder:text-slate-500"
                      />
                      <button
                        type="submit"
                        className="min-h-[36px] px-2.5 py-1 bg-cyan-600/30 hover:bg-cyan-600/45 border border-cyan-400 text-cyan-100 text-[10px] font-mono font-bold uppercase rounded-[2px] cursor-pointer"
                      >
                        Unlock
                      </button>
                    </div>
                    {passkeyStatus === 'invalid' && (
                      <div className="text-[10px] font-mono text-rose-300">
                        Invalid passkey. Check exact capitalization.
                      </div>
                    )}
                  </form>
                )}

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800">
                  {campaignSave.credits < 150 && (
                    <button
                      type="button"
                      onClick={onEmergencyGrant}
                      className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono font-bold uppercase bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-400 text-emerald-100 rounded-[2px] cursor-pointer ${
                        isTouch ? 'min-h-[44px]' : ''
                      }`}
                    >
                      <Plus className="w-3 h-3" />
                      <span>Emergency Grant (+250 Cr)</span>
                    </button>
                  )}
                  {!isCampaignMode && (
                    <button
                      type="button"
                      onClick={() => onGrantTestCredits(500)}
                      className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono font-bold uppercase bg-[#121A24] hover:bg-[#192638] border border-amber-500/70 text-amber-200 rounded-[2px] cursor-pointer ${
                        isTouch ? 'min-h-[44px]' : ''
                      }`}
                    >
                      <Plus className="w-3 h-3" />
                      <span>+500 Cr Arcade Stipend</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onResetCampaignProgress}
                    className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono font-semibold uppercase bg-[#121A24] hover:bg-rose-950/50 border border-slate-700 hover:border-rose-500/70 text-slate-300 hover:text-rose-200 rounded-[2px] cursor-pointer ml-auto ${
                      isTouch ? 'min-h-[44px]' : ''
                    }`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Career Cache</span>
                  </button>
                </div>
              </div>

              {renderRefuelCard()}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Reactor Upgrades (10 Systems · 4 Tiers)</span>
                  </span>
                </div>

                {upgradeCategories.map((cat) => (
                  <div key={cat.id} className="space-y-2">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-1">
                      {cat.label}
                    </div>
                    {REACTOR_UPGRADES.filter((u) => u.category === cat.id).map((upg) => {
                      const level = campaignSave.upgrades[upg.key];
                      const isMax = level >= upg.maxLevel;
                      const nextCost = isMax ? 0 : upg.costs[level];
                      const canAfford = !isMax && campaignSave.credits >= nextCost;

                      return (
                        <div
                          key={upg.key}
                          className="bg-[#080C12] border border-slate-800 rounded-[2px] p-2.5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-100">
                                {upg.name}
                              </div>
                              <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                                {upg.description}
                              </div>
                            </div>
                            <span className="text-[11px] font-mono font-bold tabular-nums text-cyan-300 shrink-0">
                              Lv {level}/{upg.maxLevel}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-1">
                                {[0, 1, 2, 3].map((tierIdx) => (
                                  <span
                                    key={tierIdx}
                                    className={`h-1.5 w-6 rounded-[1px] ${
                                      tierIdx < level ? 'bg-emerald-400' : 'bg-slate-800'
                                    }`}
                                  />
                                ))}
                              </div>
                              <div className="text-[10px] font-mono text-emerald-300 truncate">
                                {upg.effectPerLevel}
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={isMax || !canAfford}
                              onClick={() => onBuyUpgrade(upg.key)}
                              className={`px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase border rounded-[2px] shrink-0 transition-colors ${
                                isTouch ? 'min-h-[44px]' : ''
                              } ${
                                isMax
                                  ? 'bg-emerald-950/30 border-emerald-700/70 text-emerald-300 cursor-default'
                                  : canAfford
                                  ? 'bg-amber-600/35 hover:bg-amber-500/45 border-amber-400 text-amber-100 cursor-pointer'
                                  : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {isMax ? 'MAXED' : `Buy (${nextCost} Cr)`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Campaign Dispatch Contracts (All 10 Open)
                </div>
                <div className="space-y-1.5">
                  {CAMPAIGN_SHIFTS.map((shift) => {
                    const cleared = campaignSave.completedShifts.includes(shift.id);
                    const isCurrent = activeShiftState?.shiftId === shift.id;
                    return (
                      <button
                        key={shift.id}
                        type="button"
                        onClick={() => {
                          onStartCampaignShift(shift.id);
                          onClose();
                        }}
                        className={`w-full min-h-[44px] text-left p-2.5 border rounded-[2px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          isCurrent
                            ? 'bg-emerald-950/35 border-emerald-400 text-emerald-100'
                            : 'bg-[#080C12] hover:bg-[#101824] border-slate-800 text-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">
                            {shift.code}: {shift.title}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">
                            {shift.objectiveSummary} · +{shift.basePayout} Cr · -{shift.failurePenalty} Cr
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold uppercase shrink-0 ${
                            cleared ? 'text-emerald-300' : 'text-cyan-300'
                          }`}
                        >
                          {cleared ? 'Cleared' : isCurrent ? 'Active' : 'Launch'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {effectiveTab === 'faults' && !isCampaignMode && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  TWR-1 Fault Injection Matrix (Arcade)
                </span>
                {hasAnyFault && (
                  <button
                    type="button"
                    onClick={onClearAllFaults}
                    className={`px-2.5 py-1 text-[11px] font-mono uppercase bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 rounded-[2px] cursor-pointer ${
                      isTouch ? 'min-h-[44px]' : ''
                    }`}
                  >
                    Clear All Faults
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {faultConfigs.map((fc) => (
                  <button
                    key={fc.key}
                    type="button"
                    disabled={state.coreFailed}
                    onClick={() => onToggleFault(fc.key)}
                    className={`w-full text-left p-2.5 border rounded-[2px] transition-colors flex items-start justify-between gap-3 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
                      isTouch ? 'min-h-[44px]' : ''
                    } ${
                      fc.active
                        ? 'bg-rose-950/50 border-rose-500/80 text-rose-100'
                        : 'bg-[#080C12] border-slate-800 text-slate-200 hover:border-slate-700 hover:bg-[#101722]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">{fc.label}</div>
                      <div className="text-[11px] font-mono text-slate-300 mt-1 leading-relaxed">
                        {fc.detail}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-[2px] border shrink-0 ${
                        fc.active
                          ? 'bg-rose-600/35 border-rose-400 text-rose-100'
                          : 'bg-slate-900 border-slate-600 text-slate-300'
                      }`}
                    >
                      {fc.active ? 'ACTIVE' : 'INJECT'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {effectiveTab === 'endings' && !isCampaignMode && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  onResetNominal();
                  onClose();
                }}
                className="w-full min-h-[44px] py-2.5 px-4 bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-400 text-emerald-100 rounded-[2px] flex items-center justify-center gap-2 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4 text-emerald-300" />
                <span>RESET TO NOMINAL</span>
              </button>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
                  AUTOMATE ENDING (ARCADE)
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Trigger an automated progression that overrides safety interlocks and drives TWR-1 directly toward a catastrophic ending sequence.
                </p>
              </div>

              {endingSequence && !state.coreFailed && (
                <div className="p-3 bg-rose-950/60 border border-rose-400 rounded-[2px] space-y-2">
                  <div className="text-xs font-mono font-bold text-rose-100">
                    ACTIVE SEQUENCE:{' '}
                    {endingSequence === 'meltdown'
                      ? 'MELTDOWN SEQUENCE'
                      : 'PRESSURE BLOWOUT SEQUENCE'}
                  </div>
                  <button
                    type="button"
                    onClick={onCancelEndingSequence}
                    className="w-full min-h-[44px] py-1.5 px-3 text-xs font-mono font-semibold bg-slate-900 hover:bg-slate-800 border border-rose-300 text-rose-100 rounded-[2px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Abort Automated Ending</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={state.coreFailed || endingSequence !== null}
                onClick={() => {
                  onTriggerEndingSequence('meltdown');
                  onClose();
                }}
                className="w-full text-left p-4 bg-[#11080B] hover:bg-rose-950/50 border border-rose-700/80 hover:border-rose-400 rounded-[2px] transition-colors space-y-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                    <Flame className="w-5 h-5 text-amber-400 shrink-0" />
                    <span>MELTDOWN SEQUENCE</span>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-rose-950 border border-rose-500 text-rose-200 rounded-[2px]">
                    Thermal &gt;{derivedLimits.meltdownTemp}°C
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Bypasses interlocks, kills primary and condenser cooling, and pulls control rods to drive a runaway thermal excursion past {derivedLimits.meltdownTemp}°C cladding melt.
                </p>
              </button>

              <button
                type="button"
                disabled={state.coreFailed || endingSequence !== null}
                onClick={() => {
                  onTriggerEndingSequence('blowout');
                  onClose();
                }}
                className="w-full text-left p-4 bg-[#11080B] hover:bg-rose-950/50 border border-rose-700/80 hover:border-rose-400 rounded-[2px] transition-colors space-y-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-rose-300">
                    <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0" />
                    <span>PRESSURE BLOWOUT SEQUENCE</span>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-rose-950 border border-rose-500 text-rose-200 rounded-[2px]">
                    Pressure &gt;{derivedLimits.rupturePressure}b
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Seals steam relief, boosts heaters with pressure relief disabled, and surges primary pressure past {derivedLimits.rupturePressure} bar with inward steam plumes, pressure shockwave, and containment rupture.
                </p>
              </button>
            </div>
          )}

          {effectiveTab === 'logs' && (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                TWR-1 Timestamped Event &amp; Alarm History
              </div>
              <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] p-2.5 space-y-1.5 font-mono text-[11px]">
                {logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start gap-2 leading-snug border-b border-slate-900 pb-1.5"
                  >
                    <span className="text-slate-400 tabular-nums shrink-0">
                      [{formatSimClock(entry.simTime)}]
                    </span>
                    <span
                      className={`font-semibold shrink-0 ${
                        entry.severity === 'CRIT'
                          ? 'text-rose-400'
                          : entry.severity === 'WARN'
                          ? 'text-amber-300'
                          : 'text-cyan-300'
                      }`}
                    >
                      {entry.severity}
                    </span>
                    <span className="text-slate-100 break-words">{entry.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {effectiveTab === 'presets' && (
            <div className="space-y-4">
              {renderRefuelCard()}

              <div className="bg-[#080C12] border border-slate-800 rounded-[2px] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                    <Target className="w-3.5 h-3.5" />
                    <span>MOE POWER GUIDELINES</span>
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 border rounded-[2px] ${
                      moeInBand
                        ? 'bg-emerald-950/50 border-emerald-500 text-emerald-200'
                        : 'bg-amber-950/50 border-amber-500 text-amber-200'
                    }`}
                  >
                    {moeInBand ? 'IN BAND' : 'OUT OF BAND'}
                  </span>
                </div>

                {isCampaignMode ? (
                  <div className="text-[11px] font-mono text-slate-300 bg-[#0D131C] border border-slate-800 px-2.5 py-1.5 rounded-[2px]">
                    Contract MOE Preset: {formatMoeToleranceLabel(moeTolerance)} (Upgrade MOE Precision Tuner in Career to widen band)
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                    {moeOptions.map((opt) => (
                      <button
                        key={String(opt)}
                        type="button"
                        onClick={() => onChangeMoeTolerance(opt)}
                        className={`min-h-[44px] px-1 py-1.5 text-[10px] font-mono font-bold border rounded-[2px] transition-colors cursor-pointer ${
                          moeTolerance === opt
                            ? 'bg-cyan-600/35 border-cyan-400 text-cyan-100'
                            : 'bg-[#101722] hover:bg-[#172233] border-slate-700 text-slate-300'
                        }`}
                      >
                        {formatMoeToleranceLabel(opt)}
                      </button>
                    ))}
                  </div>
                )}

                <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] p-2 text-[11px] font-mono tabular-nums space-y-1">
                  <div className="flex items-center justify-between text-slate-200">
                    <span>Target Band</span>
                    <span className="text-cyan-300 font-semibold">
                      {controls.gridDemand} +/- {activeMoeMWe} MWe ({moeBandMin}-{moeBandMax})
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Cumulative In-Band / Out</span>
                    <span>
                      {formatSimClock(state.moeInBandTime)} / {formatSimClock(state.moeOutOfBandTime)} ({moeInBandPct}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-[#080C12] border border-slate-800 rounded-[2px] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                    <Monitor className="w-3.5 h-3.5" />
                    <span>LAYOUT PROFILE</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-300">
                    Detected: {detectedLayout.toUpperCase()} · Active: {deviceLayout.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1">
                  {layoutOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeLayoutPreference(opt.id)}
                      className={`min-h-[44px] py-1.5 text-[11px] font-mono font-bold uppercase border rounded-[2px] transition-colors cursor-pointer ${
                        layoutPreference === opt.id
                          ? 'bg-cyan-600/35 border-cyan-400 text-cyan-100'
                          : 'bg-[#101722] hover:bg-[#172233] border-slate-700 text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] font-mono text-slate-400 leading-snug">
                  AUTO adapts to Mobile, Tablet, PC, or TV on resize and orientation changes. Select any profile above to override manually.
                </p>
              </div>

              {!isCampaignMode && (
                <div className="bg-[#080C12] border border-slate-800 rounded-[2px] p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                      REACTOR PARAMETERS &amp; LIMITS (ARCADE)
                    </span>
                    <button
                      type="button"
                      onClick={onResetLimits}
                      className={`px-2 py-0.5 text-[10px] font-mono uppercase bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-[2px] cursor-pointer ${
                        isTouch ? 'min-h-[44px] px-3' : ''
                      }`}
                    >
                      Restore Defaults
                    </button>
                  </div>

                  <div className="space-y-3 text-[11px] font-mono tabular-nums">
                    <div className="space-y-1 border-b border-slate-800/80 pb-2.5">
                      <div className="flex items-center justify-between text-slate-200 font-semibold">
                        <span>Thermal Power (%)</span>
                        <span className="text-cyan-300">
                          {limits.powerMin}% - {derivedLimits.scramPower}% Trip
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <LimitNumberField
                          label="Min (0-100%)"
                          value={limits.powerMin}
                          min={0}
                          max={100}
                          unit="%"
                          onCommit={(v) =>
                            onChangeLimits({
                              ...limits,
                              powerMin: v,
                              powerMax: Math.max(v + 40, limits.powerMax),
                            })
                          }
                        />
                        <LimitNumberField
                          label="Danger Max (up to 500%)"
                          value={limits.powerMax}
                          min={Math.max(60, limits.powerMin + 40)}
                          max={500}
                          unit="%"
                          onCommit={(v) => onChangeLimits({ ...limits, powerMax: v })}
                        />
                      </div>
                      <div className="text-[10px] text-emerald-300">
                        Green Zone: {derivedLimits.powerSafeMin}-{derivedLimits.powerSafeMax}% · Turbine Rated Max: {(derivedLimits.maxElectricalMWe / 1000).toFixed(2)} GW ({derivedLimits.maxElectricalMWe} MWe)
                      </div>
                    </div>

                    <div className="space-y-2 border-b border-slate-800/80 pb-2.5">
                      <div className="flex items-center justify-between text-slate-200 font-semibold">
                        <span>Core Outlet Temp (°C)</span>
                        <span className="text-amber-300">
                          {limits.tempMin}°C - {derivedLimits.scramTemp}°C Trip
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <LimitNumberField
                          label="Min (30-200°C)"
                          value={limits.tempMin}
                          min={30}
                          max={200}
                          unit="°C"
                          onCommit={(v) =>
                            onChangeLimits({
                              ...limits,
                              tempMin: v,
                              tempMax: Math.max(v + 80, limits.tempMax),
                            })
                          }
                        />
                        <LimitNumberField
                          label="Danger Max (up to 800°C)"
                          value={limits.tempMax}
                          min={Math.max(150, limits.tempMin + 80)}
                          max={800}
                          unit="°C"
                          onCommit={(v) => onChangeLimits({ ...limits, tempMax: v })}
                        />
                      </div>
                      <div className="text-[10px] text-emerald-300">
                        Green Zone: {derivedLimits.tempSafeMin}-{derivedLimits.tempSafeMax}°C · Meltdown: {derivedLimits.meltdownTemp}°C
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-slate-200 font-semibold">
                        <span>Primary Pressure (bar)</span>
                        <span className="text-sky-300">
                          {limits.pressureMin}b - {derivedLimits.scramPressure}b Trip
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <LimitNumberField
                          label="Min (0-100 bar)"
                          value={limits.pressureMin}
                          min={0}
                          max={100}
                          unit="bar"
                          onCommit={(v) =>
                            onChangeLimits({
                              ...limits,
                              pressureMin: v,
                              pressureMax: Math.max(v + 50, limits.pressureMax),
                            })
                          }
                        />
                        <LimitNumberField
                          label="Danger Max (up to 300 bar)"
                          value={limits.pressureMax}
                          min={Math.max(80, limits.pressureMin + 50)}
                          max={300}
                          unit="bar"
                          onCommit={(v) => onChangeLimits({ ...limits, pressureMax: v })}
                        />
                      </div>
                      <div className="text-[10px] text-emerald-300">
                        Green Zone: {derivedLimits.pressureSafeMin}-{derivedLimits.pressureSafeMax} bar · Blowout: {derivedLimits.rupturePressure} bar
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-[#080C12] border border-slate-800 rounded-[2px] p-3 space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Audio Settings
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`min-h-[44px] flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-semibold border rounded-[2px] cursor-pointer ${
                      muted
                        ? 'bg-rose-950/40 border-rose-500 text-rose-200'
                        : 'bg-[#121A24] border-slate-600 text-cyan-200'
                    }`}
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{muted ? 'Master Audio: MUTED' : 'Master Audio: ON'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleAmbientHum}
                    className={`min-h-[44px] flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-semibold border rounded-[2px] cursor-pointer ${
                      ambientHumMuted
                        ? 'bg-amber-600/30 border-amber-400 text-amber-100'
                        : 'bg-[#121A24] border-slate-600 text-slate-200'
                    }`}
                  >
                    <Waves className="w-3.5 h-3.5" />
                    <span>{ambientHumMuted ? 'AMBIENT HUM: MUTED' : 'MUTE AMBIENT HUM'}</span>
                  </button>
                </div>
                <label className="flex items-center justify-between gap-3 text-[11px] font-mono text-slate-300">
                  <span>Master Volume ({Math.round(volume * 100)}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(volume * 100)}
                    onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                    className="pwr-slider w-36"
                  />
                </label>
              </div>

              {!isCampaignMode && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                    TWR-1 Arcade Initial Conditions &amp; Resets
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onResetNominal();
                      onClose();
                    }}
                    className="w-full min-h-[44px] text-left p-3 bg-emerald-950/30 hover:bg-emerald-950/50 border border-emerald-500/80 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-emerald-200 flex items-center gap-1.5">
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>RESET TO NOMINAL (100% / 1.00 GW)</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 mt-1">
                        Clears all faults &amp; trips · Restores 1000 MWe &amp; 100% Core Fuel
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onResetHotStandby();
                      onClose();
                    }}
                    className="w-full min-h-[44px] text-left p-3 bg-[#080C12] hover:bg-[#101824] border border-slate-700 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5" />
                        <span>Low-Power Hot Synchronization (250 MWe)</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 mt-1">
                        Rods 51.00% · 154 bar · 25% power · Ready for power ramp
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onResetDeadReactor();
                      onClose();
                    }}
                    className="w-full min-h-[44px] text-left p-3 bg-[#080C12] hover:bg-[#101824] border border-slate-700 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                        <PowerOff className="w-3.5 h-3.5" />
                        <span>Dead Reactor (0% Power)</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 mt-1">
                        Rods 100.00% · 1.0 bar · 30°C · Pumps offline · 0 MWe
                      </div>
                    </div>
                  </button>
                </div>
              )}

              <div className="bg-[#080C12] border border-slate-800 rounded-[2px] p-3 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-cyan-300">
                  <Keyboard className="w-4 h-4" />
                  <span>Keyboard &amp; TV Controls</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-300">Pause / Resume Simulation</span>
                    <kbd className="px-2 py-0.5 bg-[#121A24] border border-slate-600 rounded-[2px] text-slate-100">
                      Space
                    </kbd>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-300">Withdraw / Insert Rods (0.1%)</span>
                    <span className="flex items-center gap-1">
                      <kbd className="px-2 py-0.5 bg-[#121A24] border border-slate-600 rounded-[2px] text-cyan-200">
                        [
                      </kbd>
                      <kbd className="px-2 py-0.5 bg-[#121A24] border border-slate-600 rounded-[2px] text-amber-200">
                        ]
                      </kbd>
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-300">Master ACK (Silence Alarms)</span>
                    <kbd className="px-2 py-0.5 bg-[#121A24] border border-slate-600 rounded-[2px] text-amber-200">
                      M
                    </kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">TV Focus Navigation</span>
                    <kbd className="px-2 py-0.5 bg-[#121A24] border border-slate-600 rounded-[2px] text-cyan-200">
                      D-Pad / Arrows
                    </kbd>
                  </div>
                </div>
              </div>

              <OperatorQuickGuide
                state={state}
                controls={controls}
                derivedLimits={derivedLimits}
              />
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

