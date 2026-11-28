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
} from 'lucide-react';
import {
  ControlInputs,
  FAILURE_THRESHOLDS,
  FaultState,
  LogEntry,
  ReactorState,
  SCRAM_THRESHOLDS,
  formatSimClock,
} from '../simulation/pwrPhysics';
import { OperatorQuickGuide } from './OperatorQuickGuide';

export type UtilitiesTab = 'faults' | 'logs' | 'presets';

interface UtilitiesDrawerProps {
  open: boolean;
  activeTab: UtilitiesTab;
  onSelectTab: (tab: UtilitiesTab) => void;
  onClose: () => void;
  state: ReactorState;
  controls: ControlInputs;
  faults: FaultState;
  onToggleFault: (key: keyof FaultState) => void;
  onClearAllFaults: () => void;
  logs: LogEntry[];
  onResetNominal: () => void;
  onResetHotStandby: () => void;
  onResetColdShutdown: () => void;
}

export const UtilitiesDrawer: React.FC<UtilitiesDrawerProps> = ({
  open,
  activeTab,
  onSelectTab,
  onClose,
  state,
  controls,
  faults,
  onToggleFault,
  onClearAllFaults,
  logs,
  onResetNominal,
  onResetHotStandby,
  onResetColdShutdown,
}) => {
  if (!open) return null;

  const hasAnyFault =
    faults.pumpTrip ||
    faults.steamLineLeak ||
    faults.controlRodStuck ||
    faults.sensorDrift;

  const faultConfigs: {
    key: keyof FaultState;
    label: string;
    detail: string;
    active: boolean;
  }[] = [
    {
      key: 'pumpTrip',
      label: 'Primary Pump Trip',
      detail: 'Trips TWR-1 primary coolant pump, coasting down to natural circulation.',
      active: faults.pumpTrip,
    },
    {
      key: 'steamLineLeak',
      label: 'Steam Line Leak',
      detail: 'Ruptures secondary steam header, reducing SG pressure and water inventory.',
      active: faults.steamLineLeak,
    },
    {
      key: 'controlRodStuck',
      label: 'Control Rod Stuck',
      detail: 'Jams motorized control rod bank drive; automatic SCRAM override remains active.',
      active: faults.controlRodStuck,
    },
    {
      key: 'sensorDrift',
      label: 'Sensor Drift',
      detail: 'Injects instrumentation drift onto displayed core outlet temp and pressure gauges.',
      active: faults.sensorDrift,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="TWR-1 Utilities, Fault Injection, and Event Log"
    >
      <div className="flex-1" onClick={onClose} />

      <aside className="w-full max-w-md bg-[#0B1017] border-l border-slate-700 h-full flex flex-col shadow-2xl">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              TWR-1 Utilities &amp; Diagnostics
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

        <div className="grid grid-cols-3 border-b border-slate-800 bg-[#070A0F] p-1 gap-1">
          <button
            type="button"
            onClick={() => onSelectTab('faults')}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-mono rounded-[2px] transition-colors cursor-pointer ${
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
            onClick={() => onSelectTab('logs')}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-mono rounded-[2px] transition-colors cursor-pointer ${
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
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-mono rounded-[2px] transition-colors cursor-pointer ${
              activeTab === 'presets'
                ? 'bg-[#121A24] text-cyan-300 border border-slate-700'
                : 'text-slate-300 hover:text-white border border-transparent'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Presets &amp; Keys</span>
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
                    className={`w-full text-left p-3 border rounded-[2px] transition-colors flex items-start justify-between gap-3 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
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
                    onResetColdShutdown();
                    onClose();
                  }}
                  className="w-full text-left p-3 bg-[#080C12] hover:bg-[#101824] border border-slate-700 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                      <PowerOff className="w-3.5 h-3.5" />
                      <span>Cold Shutdown (Dead Reactor · 0% Power)</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-300 mt-1">
                      Rods 100.00% · 1.0 bar · 30°C · Pumps off · 0 MWe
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
                    · Nominal Zone: 85-105% Power · 295-330°C · 145-162 bar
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
                    · Containment Rupture: &gt; {FAILURE_THRESHOLDS.CONTAINMENT_RUPTURE_PRESSURE} bar Primary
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
