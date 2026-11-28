import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldOff,
  Lock,
  Unlock,
  AlertTriangle,
  ScrollText,
  Wrench,
} from 'lucide-react';
import {
  FaultState,
  LogEntry,
  ReactorState,
  SCRAM_THRESHOLDS,
  SafetyInterlocks,
  areAllSafetiesArmed,
  formatSimClock,
} from '../simulation/pwrPhysics';

interface RightSafetyPanelProps {
  state: ReactorState;
  interlocks: SafetyInterlocks;
  faults: FaultState;
  logs: LogEntry[];
  onToggleInterlock: (key: keyof SafetyInterlocks) => void;
  onToggleAllSafeties: () => void;
  onToggleGuardSound: () => void;
  onOpenUtilities: (tab: 'faults' | 'logs' | 'presets') => void;
  tutorialStep: number | null;
}

export const RightSafetyPanel: React.FC<RightSafetyPanelProps> = ({
  state,
  interlocks,
  faults,
  logs,
  onToggleInterlock,
  onToggleAllSafeties,
  onToggleGuardSound,
  onOpenUtilities,
  tutorialStep,
}) => {
  const [bypassGuardOpen, setBypassGuardOpen] = useState(false);
  const allArmed = areAllSafetiesArmed(interlocks);
  const blackout = state.coreFailed;

  const interlockList: {
    key: keyof SafetyInterlocks;
    label: string;
    hint: string;
    setpoint: string;
    liveValue: string;
    armed: boolean;
    tripping: boolean;
  }[] = [
    {
      key: 'highFluxArmed',
      label: 'High Flux SCRAM Interlock',
      hint: 'Auto-drops rods if power exceeds 118%',
      setpoint: `> ${SCRAM_THRESHOLDS.THERMAL_POWER}%`,
      liveValue: blackout ? '--.-' : `${state.thermalPower.toFixed(1)}%`,
      armed: interlocks.highFluxArmed,
      tripping: state.thermalPower > SCRAM_THRESHOLDS.THERMAL_POWER,
    },
    {
      key: 'highTempArmed',
      label: 'High Core Temp SCRAM Interlock',
      hint: 'Auto-drops rods if core outlet exceeds 345°C',
      setpoint: `> ${SCRAM_THRESHOLDS.CORE_OUTLET_TEMP}°C`,
      liveValue: blackout ? '--.-' : `${state.coreOutletTemp.toFixed(1)}°C`,
      armed: interlocks.highTempArmed,
      tripping: state.coreOutletTemp > SCRAM_THRESHOLDS.CORE_OUTLET_TEMP,
    },
    {
      key: 'overpressureArmed',
      label: 'Overpressure SCRAM Interlock',
      hint: 'Auto-drops rods if pressure exceeds 175 bar',
      setpoint: `> ${SCRAM_THRESHOLDS.PRIMARY_PRESSURE} bar`,
      liveValue: blackout ? '--.-' : `${state.primaryPressure.toFixed(1)} b`,
      armed: interlocks.overpressureArmed,
      tripping: state.primaryPressure > SCRAM_THRESHOLDS.PRIMARY_PRESSURE,
    },
    {
      key: 'lowFlowArmed',
      label: 'Low Coolant Flow Trip',
      hint: 'Auto-trips reactor if flow falls below 15% under load',
      setpoint: `< ${SCRAM_THRESHOLDS.LOW_FLOW_SPEED}% @ >${SCRAM_THRESHOLDS.LOW_FLOW_MIN_POWER}%`,
      liveValue: blackout ? '--.-' : `${state.pumpSpeed.toFixed(0)}%`,
      armed: interlocks.lowFlowArmed,
      tripping:
        state.pumpSpeed < SCRAM_THRESHOLDS.LOW_FLOW_SPEED &&
        state.thermalPower > SCRAM_THRESHOLDS.LOW_FLOW_MIN_POWER,
    },
  ];

  const activeFaults = [
    faults.pumpTrip && 'Pump Trip',
    faults.steamLineLeak && 'Steam Leak',
    faults.controlRodStuck && 'Rod Stuck',
    faults.sensorDrift && 'Sensor Drift',
  ].filter(Boolean) as string[];

  const handleToggleGuard = () => {
    if (blackout) return;
    setBypassGuardOpen((v) => !v);
    onToggleGuardSound();
  };

  return (
    <section
      aria-label="TWR-1 Auto Protection Bypass and Safety Status"
      className="bg-[#0B1017] border border-slate-800 rounded-[2px] p-2.5 flex flex-col justify-between gap-2 h-full min-h-0"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 shrink-0">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          TWR-1 Safety &amp; Interlocks
        </h2>
        <span
          className={`text-[10px] font-mono font-semibold ${
            blackout
              ? 'text-rose-400'
              : allArmed
              ? 'text-emerald-400'
              : 'text-amber-300'
          }`}
        >
          {blackout ? 'BREACHED' : allArmed ? 'ARMED' : 'BYPASS ACTIVE'}
        </span>
      </div>

      <div
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all ${
          tutorialStep === 5
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-amber-900/50'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
              Auto Protection Bypass
            </div>
            <div className="text-[9px] font-mono text-slate-400">
              {blackout
                ? 'Control bus offline'
                : bypassGuardOpen
                ? 'Bypass switches unlocked'
                : 'Lift guard to toggle bypasses'}
            </div>
          </div>

          <button
            type="button"
            disabled={blackout}
            onClick={handleToggleGuard}
            className={`flex items-center gap-1 px-2 py-1 text-[10px] font-mono uppercase border rounded-[2px] transition-colors shrink-0 ${
              blackout
                ? 'opacity-40 cursor-not-allowed bg-slate-900 border-slate-800 text-slate-500'
                : bypassGuardOpen
                ? 'bg-amber-500/20 border-amber-500/70 text-amber-200 cursor-pointer'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 cursor-pointer'
            }`}
          >
            {bypassGuardOpen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
            <span>{bypassGuardOpen ? 'Unlocked' : 'Guard'}</span>
          </button>
        </div>

        <button
          type="button"
          disabled={!bypassGuardOpen || blackout}
          onClick={onToggleAllSafeties}
          className={`w-full py-1.5 px-2 text-[10px] font-mono font-bold uppercase tracking-wider border rounded-[2px] flex items-center justify-center gap-1.5 transition-colors ${
            !bypassGuardOpen || blackout
              ? 'opacity-50 cursor-not-allowed bg-[#0D131C] border-slate-800 text-slate-400'
              : allArmed
              ? 'bg-emerald-950/40 hover:bg-emerald-900/50 border-emerald-600/70 text-emerald-300 cursor-pointer'
              : 'bg-amber-950/60 hover:bg-amber-900/60 border-amber-500 text-amber-200 cursor-pointer'
          }`}
        >
          {allArmed ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
          <span>
            {allArmed ? 'ALL AUTO SAFETIES: ARMED' : 'ALL AUTO SAFETIES: BYPASSED'}
          </span>
        </button>

        <div className="space-y-1 pt-0.5">
          {interlockList.map((item) => (
            <div
              key={item.key}
              title={item.hint}
              className={`px-2 py-1 border rounded-[2px] flex items-center justify-between gap-2 ${
                !item.armed
                  ? 'bg-amber-950/35 border-amber-600/70'
                  : item.tripping
                  ? 'bg-rose-950/40 border-rose-500/70'
                  : 'bg-[#0D131C] border-slate-800'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-medium text-slate-200 truncate">
                  {item.label}
                </div>
                <div className="text-[9px] font-mono tabular-nums text-slate-400">
                  {item.liveValue} / Trip {item.setpoint}
                </div>
              </div>

              <button
                type="button"
                disabled={!bypassGuardOpen || blackout}
                onClick={() => onToggleInterlock(item.key)}
                className={`px-2 py-0.5 text-[9px] font-mono font-semibold uppercase border rounded-[2px] shrink-0 transition-colors ${
                  !bypassGuardOpen || blackout
                    ? 'opacity-50 cursor-not-allowed bg-slate-900 border-slate-700 text-slate-400'
                    : item.armed
                    ? 'bg-emerald-950/50 hover:bg-emerald-900/50 border-emerald-600/60 text-emerald-300 cursor-pointer'
                    : 'bg-amber-600/30 hover:bg-amber-600/45 border-amber-400 text-amber-200 cursor-pointer'
                }`}
              >
                {item.armed ? 'ARMED' : 'BYPASS'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#080C12] border border-slate-800 rounded-[2px] p-2 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-200">
            Active Plant Faults
          </span>
          <button
            type="button"
            onClick={() => onOpenUtilities('faults')}
            className="flex items-center gap-1 text-[10px] font-mono text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            <Wrench className="w-3 h-3" />
            <span>Fault Panel</span>
          </button>
        </div>

        {activeFaults.length === 0 ? (
          <div className="text-[10px] font-mono text-emerald-400 bg-emerald-950/20 border border-emerald-900/50 px-2 py-1 rounded-[2px]">
            TWR-1 PLANT STATUS: NO ACTIVE FAULTS
          </div>
        ) : (
          <div className="flex flex-wrap gap-1">
            {activeFaults.map((f) => (
              <span
                key={f}
                className="flex items-center gap-1 text-[10px] font-mono text-rose-200 bg-rose-950/50 border border-rose-600/70 px-1.5 py-0.5 rounded-[2px]"
              >
                <AlertTriangle className="w-3 h-3 text-rose-400" />
                {f}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] p-2 flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-between text-[10px] font-mono pb-1 border-b border-slate-800 shrink-0">
          <span className="uppercase tracking-wider font-semibold text-slate-300">
            Recent TWR-1 Events
          </span>
          <button
            type="button"
            onClick={() => onOpenUtilities('logs')}
            className="flex items-center gap-1 text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            <ScrollText className="w-3 h-3" />
            <span>Full Log ({logs.length})</span>
          </button>
        </div>

        <div className="mt-1 flex-1 overflow-y-auto space-y-1 pr-1 font-mono text-[10px]">
          {logs.slice(0, 6).map((entry) => (
            <div
              key={entry.id}
              className="flex items-start gap-1.5 leading-snug border-b border-slate-900/80 pb-1"
            >
              <span className="text-slate-500 tabular-nums shrink-0">
                [{formatSimClock(entry.simTime)}]
              </span>
              <span
                className={`font-semibold shrink-0 ${
                  entry.severity === 'CRIT'
                    ? 'text-rose-400'
                    : entry.severity === 'WARN'
                    ? 'text-amber-300'
                    : 'text-cyan-400'
                }`}
              >
                {entry.severity}
              </span>
              <span className="text-slate-300 break-words">{entry.message}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
