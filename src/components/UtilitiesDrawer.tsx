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
} from 'lucide-react';
import {
  ControlInputs,
  DerivedReactorLimits,
  EndingSequence,
  FaultState,
  LogEntry,
  ReactorLimitsConfig,
  ReactorState,
  formatSimClock,
} from '../simulation/pwrPhysics';
import { DeviceLayout, LayoutPreference } from '../utils/deviceLayout';
import { OperatorQuickGuide } from './OperatorQuickGuide';

export type UtilitiesTab = 'faults' | 'endings' | 'logs' | 'presets';

interface UtilitiesDrawerProps {
  open: boolean;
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

export const UtilitiesDrawer: React.FC<UtilitiesDrawerProps> = ({
  open,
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
}) => {
  if (!open) return null;

  const isTouch = deviceLayout === 'mobile' || deviceLayout === 'tablet';
  const hasAnyFault = Object.values(faults).some(Boolean);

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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="TWR-1 Utilities, Fault Injection, Parameters, Automated Endings, and Event Log"
    >
      <div className="flex-1" onClick={onClose} />

      <aside className="w-full max-w-md bg-[#0B1017] border-l border-slate-700 h-[100dvh] flex flex-col shadow-2xl">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              TWR-1 Utilities &amp; Endings
            </h2>
            <p className="text-xs font-mono text-slate-300">
              Toasts Web Reactor · Console Configuration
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

        <div className="grid grid-cols-4 border-b border-slate-800 bg-[#070A0F] p-1 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('faults')}
            className={`min-h-[44px] flex items-center justify-center gap-1 py-2 text-[11px] font-mono rounded-[2px] transition-colors cursor-pointer ${
              activeTab === 'faults'
                ? 'bg-[#121A24] text-cyan-300 border border-slate-700'
                : 'text-slate-300 hover:text-white border border-transparent'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Faults</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('endings')}
            className={`min-h-[44px] flex items-center justify-center gap-1 py-2 text-[11px] font-mono rounded-[2px] transition-colors cursor-pointer ${
              activeTab === 'endings'
                ? 'bg-rose-950/70 text-rose-200 border border-rose-500/80'
                : 'text-rose-300 hover:text-rose-100 border border-transparent'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Endings</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('logs')}
            className={`min-h-[44px] flex items-center justify-center gap-1 py-2 text-[11px] font-mono rounded-[2px] transition-colors cursor-pointer ${
              activeTab === 'logs'
                ? 'bg-[#121A24] text-cyan-300 border border-slate-700'
                : 'text-slate-300 hover:text-white border border-transparent'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span>Log ({logs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('presets')}
            className={`min-h-[44px] flex items-center justify-center gap-1 py-2 text-[11px] font-mono rounded-[2px] transition-colors cursor-pointer ${
              activeTab === 'presets'
                ? 'bg-[#121A24] text-cyan-300 border border-slate-700'
                : 'text-slate-300 hover:text-white border border-transparent'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Layout &amp; Limits</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
          {activeTab === 'faults' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  TWR-1 Fault Injection Matrix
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

          {activeTab === 'endings' && (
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
                  AUTOMATE ENDING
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

          {activeTab === 'logs' && (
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

          {activeTab === 'presets' && (
            <div className="space-y-4">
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

              <div className="bg-[#080C12] border border-slate-800 rounded-[2px] p-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    REACTOR PARAMETERS &amp; LIMITS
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
                        {limits.powerMin}% – {limits.powerMax}% Trip
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <LimitNumberField
                        label="Min (0–100%)"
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
                      Green Zone: {derivedLimits.powerSafeMin}–{derivedLimits.powerSafeMax}% · Turbine Rated Max: 1.00 GW (1000 MWe)
                    </div>
                  </div>

                  <div className="space-y-2 border-b border-slate-800/80 pb-2.5">
                    <div className="flex items-center justify-between text-slate-200 font-semibold">
                      <span>Core Outlet Temp (°C)</span>
                      <span className="text-amber-300">
                        {limits.tempMin}°C – {limits.tempMax}°C Trip
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <LimitNumberField
                        label="Min (30–200°C)"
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
                      Green Zone: {derivedLimits.tempSafeMin}–{derivedLimits.tempSafeMax}°C · Meltdown: {derivedLimits.meltdownTemp}°C
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-slate-200 font-semibold">
                      <span>Primary Pressure (bar)</span>
                      <span className="text-sky-300">
                        {limits.pressureMin}b – {limits.pressureMax}b Trip
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <LimitNumberField
                        label="Min (0–100 bar)"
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
                      Green Zone: {derivedLimits.pressureSafeMin}–{derivedLimits.pressureSafeMax} bar · Blowout: {derivedLimits.rupturePressure} bar
                    </div>
                  </div>
                </div>
              </div>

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

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  TWR-1 Initial Conditions &amp; Resets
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
                      Clears all faults &amp; trips · Restores 1000 MWe nominal operation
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
