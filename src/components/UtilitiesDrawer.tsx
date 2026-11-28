import React from 'react';
import {
  X,
  Wrench,
  ScrollText,
  BookOpen,
  RotateCcw,
  PowerOff,
  Gauge,
  Keyboard,
  Flame,
  AlertOctagon,
  XCircle,
} from 'lucide-react';
import {
  ControlInputs,
  EndingSequence,
  FAILURE_THRESHOLDS,
  FaultState,
  LogEntry,
  ReactorState,
  SCRAM_THRESHOLDS,
  formatSimClock,
} from '../simulation/pwrPhysics';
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
  endingSequence: EndingSequence;
  onTriggerEndingSequence: (seq: Exclude<EndingSequence, null>) => void;
  onCancelEndingSequence: () => void;
  onToggleFault: (key: keyof FaultState) => void;
  onClearAllFaults: () => void;
  logs: LogEntry[];
  onResetNominal: () => void;
  onResetHotStandby: () => void;
  onResetDeadReactor: () => void;
}

export const UtilitiesDrawer: React.FC<UtilitiesDrawerProps> = ({
  open,
  activeTab,
  onSelectTab,
  onClose,
  state,
  controls,
  faults,
  endingSequence,
  onTriggerEndingSequence,
  onCancelEndingSequence,
  onToggleFault,
  onClearAllFaults,
  logs,
  onResetNominal,
  onResetHotStandby,
  onResetDeadReactor,
}) => {
  if (!open) return null;

  const hasAnyFault = Object.values(faults).some(Boolean);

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
      label: 'Pressurizer Heater Failure / Stuck Spray',
      detail: 'Disables pressurizer heating and opens continuous depressurizing spray leak.',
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
      aria-label="TWR-1 Utilities, Fault Injection, Automated Endings, and Event Log"
    >
      <div className="flex-1" onClick={onClose} />

      <aside className="w-full max-w-md bg-[#0B1017] border-l border-slate-700 h-full flex flex-col shadow-2xl">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              TWR-1 Utilities &amp; Endings
            </h2>
            <p className="text-xs font-mono text-slate-300">
              Toasts Web Reactor · Auxiliary Drawer
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close utilities drawer"
            className="p-1.5 bg-[#121A24] hover:bg-[#1B2636] border border-slate-700 rounded-[2px] text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 border-b border-slate-800 bg-[#070A0F] p-1 gap-1">
          <button
            type="button"
            onClick={() => onSelectTab('faults')}
            className={`flex items-center justify-center gap-1 py-2 text-[11px] font-mono rounded-[2px] transition-colors cursor-pointer ${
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
            className={`flex items-center justify-center gap-1 py-2 text-[11px] font-mono rounded-[2px] transition-colors cursor-pointer ${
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
            className={`flex items-center justify-center gap-1 py-2 text-[11px] font-mono rounded-[2px] transition-colors cursor-pointer ${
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
            className={`flex items-center justify-center gap-1 py-2 text-[11px] font-mono rounded-[2px] transition-colors cursor-pointer ${
              activeTab === 'presets'
                ? 'bg-[#121A24] text-cyan-300 border border-slate-700'
                : 'text-slate-300 hover:text-white border border-transparent'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Presets</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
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
                    className="px-2.5 py-1 text-[11px] font-mono uppercase bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 rounded-[2px] cursor-pointer"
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
                    className="w-full py-1.5 px-3 text-xs font-mono font-semibold bg-slate-900 hover:bg-slate-800 border border-rose-300 text-rose-100 rounded-[2px] flex items-center justify-center gap-1.5 cursor-pointer"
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
                    Thermal &gt;{FAILURE_THRESHOLDS.CORE_MELTDOWN_TEMP}°C
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Bypasses interlocks, kills primary and condenser cooling, and pulls control rods to drive a runaway thermal excursion past {FAILURE_THRESHOLDS.CORE_MELTDOWN_TEMP}°C cladding melt.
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
                    Pressure &gt;{FAILURE_THRESHOLDS.CONTAINMENT_RUPTURE_PRESSURE}b
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Seals steam relief, boosts heaters with spray disabled, and surges primary pressure past {FAILURE_THRESHOLDS.CONTAINMENT_RUPTURE_PRESSURE} bar with inward steam plumes, pressure shockwave, and containment rupture.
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
              <div className="bg-[#080C12] border border-slate-800 rounded-[2px] p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  <Keyboard className="w-4 h-4" />
                  <span>Keyboard Shortcuts</span>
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
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Master ACK (Silence Alarms)</span>
                    <kbd className="px-2 py-0.5 bg-[#121A24] border border-slate-600 rounded-[2px] text-amber-200">
                      M
                    </kbd>
                  </div>
                </div>
              </div>

              <OperatorQuickGuide state={state} controls={controls} />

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
                  className="w-full text-left p-3 bg-[#080C12] hover:bg-[#101824] border border-slate-700 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Nominal Operations (100% Power / 1000 MWe)</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-300 mt-1">
                      Rods 32.00% · 155 bar · 325°C outlet · All safeties armed
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onResetHotStandby();
                    onClose();
                  }}
                  className="w-full text-left p-3 bg-[#080C12] hover:bg-[#101824] border border-slate-700 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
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
                  className="w-full text-left p-3 bg-[#080C12] hover:bg-[#101824] border border-slate-700 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer"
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
                <div className="font-semibold uppercase tracking-wider text-slate-200">
                  TWR-1 Operating &amp; Safety Limits
                </div>
                <ul className="space-y-1.5 font-mono text-[11px] text-slate-300">
                  <li>
                    · Safe Zone: 85-112% Power · 295-336°C · 145-165 bar · 0-1550 MWe Demand
                  </li>
                  <li>
                    · Auto Flux SCRAM: &gt; {SCRAM_THRESHOLDS.THERMAL_POWER}% Thermal Power
                  </li>
                  <li>
                    · Auto Temp SCRAM: &gt; {SCRAM_THRESHOLDS.CORE_OUTLET_TEMP}°C Core Outlet
                  </li>
                  <li>
                    · Auto Overpressure SCRAM: &gt; {SCRAM_THRESHOLDS.PRIMARY_PRESSURE} bar Primary
                  </li>
                  <li className="text-rose-400">
                    · Core Meltdown: &gt; {FAILURE_THRESHOLDS.CORE_MELTDOWN_TEMP}°C Core Outlet
                  </li>
                  <li className="text-rose-400">
                    · Containment Blowout: &gt; {FAILURE_THRESHOLDS.CONTAINMENT_RUPTURE_PRESSURE} bar Primary
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
