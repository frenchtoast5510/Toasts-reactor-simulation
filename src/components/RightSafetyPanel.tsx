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
  DerivedReactorLimits,
  FaultState,
  LogEntry,
  ReactorState,
  SCRAM_THRESHOLDS,
  SafetyInterlocks,
  areAllSafetiesArmed,
  formatSimClock,
} from '../simulation/pwrPhysics';

import { DeviceLayout } from '../utils/deviceLayout';
import { UtilitiesTab } from './UtilitiesDrawer';

interface RightSafetyPanelProps {
  state: ReactorState;
  interlocks: SafetyInterlocks;
  faults: FaultState;
  derivedLimits: DerivedReactorLimits;
  logs: LogEntry[];
  onToggleInterlock: (key: keyof SafetyInterlocks) => void;
  onToggleAllSafeties: () => void;
  onToggleGuardSound: () => void;
  onOpenUtilities: (tab: UtilitiesTab) => void;
  onOpenFaultRepair: (faultKey: keyof FaultState) => void;
  campaignActive?: boolean;
  tutorialStep: number | null;
  deviceLayout?: DeviceLayout;
}

export const RightSafetyPanel: React.FC<RightSafetyPanelProps> = ({
  state,
  interlocks,
  faults,
  derivedLimits,
  logs,
  onToggleInterlock,
  onToggleAllSafeties,
  onToggleGuardSound,
  onOpenUtilities,
  onOpenFaultRepair,
  campaignActive = false,
  tutorialStep,
  deviceLayout = 'pc',
}) => {
  const [bypassGuardOpen, setBypassGuardOpen] = useState(false);
  const allArmed = areAllSafetiesArmed(interlocks);
  const blackout = state.coreFailed;
  const isTouch = deviceLayout === 'mobile' || deviceLayout === 'tablet';
  const isTv = deviceLayout === 'tv';
  const touchBtn = isTouch ? 'min-h-[44px]' : '';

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
      label: 'High Flux SCRAM',
      hint: `Auto-drops rods if power reaches ${derivedLimits.scramPower}%`,
      setpoint: `>=${derivedLimits.scramPower}%`,
      liveValue: blackout ? '--.-' : `${state.thermalPower.toFixed(1)}%`,
      armed: interlocks.highFluxArmed,
      tripping: state.thermalPower >= derivedLimits.scramPower,
    },
    {
      key: 'highTempArmed',
      label: 'High Core Temp SCRAM',
      hint: `Auto-drops rods if core outlet reaches ${derivedLimits.scramTemp}°C`,
      setpoint: `>=${derivedLimits.scramTemp}°C`,
      liveValue: blackout ? '--.-' : `${state.coreOutletTemp.toFixed(1)}°C`,
      armed: interlocks.highTempArmed,
      tripping: state.coreOutletTemp >= derivedLimits.scramTemp,
    },
    {
      key: 'overpressureArmed',
      label: 'Overpressure SCRAM',
      hint: `Auto-drops rods if pressure reaches ${derivedLimits.scramPressure} bar`,
      setpoint: `>=${derivedLimits.scramPressure}b`,
      liveValue: blackout ? '--.-' : `${state.primaryPressure.toFixed(1)}b`,
      armed: interlocks.overpressureArmed,
      tripping: state.primaryPressure >= derivedLimits.scramPressure,
    },
    {
      key: 'lowFlowArmed',
      label: 'Low Coolant Flow Trip',
      hint: `Auto-trips reactor if flow falls below ${SCRAM_THRESHOLDS.LOW_FLOW_SPEED}% under load`,
      setpoint: `<${SCRAM_THRESHOLDS.LOW_FLOW_SPEED}%`,
      liveValue: blackout ? '--.-' : `${state.effectiveFlowPct.toFixed(0)}%`,
      armed: interlocks.lowFlowArmed,
      tripping:
        state.effectiveFlowPct < SCRAM_THRESHOLDS.LOW_FLOW_SPEED &&
        state.thermalPower > SCRAM_THRESHOLDS.LOW_FLOW_MIN_POWER,
    },
  ];

  const activeFaults: { key: keyof FaultState; label: string }[] = (
    [
      faults.pumpTrip && { key: 'pumpTrip', label: 'Pump Trip' },
      faults.pumpCavitation && { key: 'pumpCavitation', label: 'RCP Cavitation' },
      faults.steamLineLeak && { key: 'steamLineLeak', label: 'SG Tube Leak' },
      faults.controlRodStuck && { key: 'controlRodStuck', label: 'CRD Jam' },
      faults.condenserVacuumDegradation && {
        key: 'condenserVacuumDegradation',
        label: 'Condenser Deg',
      },
      faults.pressurizerFault && { key: 'pressurizerFault', label: 'Pressurizer Fault' },
      faults.gridLoadRejection && { key: 'gridLoadRejection', label: 'Grid Tie Transient' },
      faults.sensorDrift && { key: 'sensorDrift', label: 'Sensor Drift' },
    ] as (false | { key: keyof FaultState; label: string })[]
  ).filter((item): item is { key: keyof FaultState; label: string } => Boolean(item));

  const handleToggleGuard = () => {
    if (blackout) return;
    setBypassGuardOpen((v) => !v);
    onToggleGuardSound();
  };

  return (
    <section
      aria-label="TWR-1 Auto Protection Bypass and Safety Status"
      className="bg-[#0B1017] border border-slate-800 rounded-[2px] p-2.5 flex flex-col justify-between gap-2 h-full min-h-0 min-w-0"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5 shrink-0 min-w-0">
        <h2 className={`${isTv ? 'text-sm' : 'text-xs'} font-semibold uppercase tracking-wider text-slate-200 truncate`}>
          TWR-1 Safeguards &amp; Interlocks
        </h2>
        <span
          className={`${isTv ? 'text-xs' : 'text-[11px]'} font-mono font-bold shrink-0 ${
            blackout
              ? 'text-rose-400'
              : allArmed
              ? 'text-emerald-400'
              : 'text-amber-300'
          }`}
        >
          {blackout ? 'BREACHED' : allArmed ? 'ARMED' : 'BYPASS'}
        </span>
      </div>

      <div
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all min-w-0 ${
          tutorialStep === 6
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-amber-900/60'
        }`}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <div className={`${isTv ? 'text-xs' : 'text-[11px]'} font-mono font-bold uppercase tracking-wide text-amber-300 truncate`}>
              Auto Protection Bypass
            </div>
            <div className="text-[10px] font-mono text-slate-300 truncate">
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
            className={`flex items-center gap-1 px-2.5 py-1 ${touchBtn} text-[10px] font-mono font-semibold uppercase border rounded-[2px] transition-colors shrink-0 ${
              blackout
                ? 'opacity-40 cursor-not-allowed bg-slate-900 border-slate-800 text-slate-500'
                : bypassGuardOpen
                ? 'bg-amber-500/25 border-amber-400 text-amber-100 cursor-pointer'
                : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 cursor-pointer'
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
          className={`w-full py-1.5 px-2 ${touchBtn} text-[10px] font-mono font-bold uppercase tracking-wider border rounded-[2px] flex items-center justify-center gap-1.5 transition-colors ${
            !bypassGuardOpen || blackout
              ? 'opacity-50 cursor-not-allowed bg-[#0D131C] border-slate-700 text-slate-300'
              : allArmed
              ? 'bg-emerald-950/45 hover:bg-emerald-900/55 border-emerald-500 text-emerald-200 cursor-pointer'
              : 'bg-amber-950/65 hover:bg-amber-900/65 border-amber-400 text-amber-100 cursor-pointer'
          }`}
        >
          {allArmed ? <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> : <ShieldOff className="w-3.5 h-3.5 shrink-0" />}
          <span className="truncate">
            {allArmed ? 'ALL AUTO SAFEGUARDS: ARMED' : 'ALL AUTO SAFEGUARDS: BYPASSED'}
          </span>
        </button>

        <div className="space-y-1 pt-0.5 min-w-0">
          {interlockList.map((item) => (
            <div
              key={item.key}
              title={item.hint}
              className={`px-2 py-1.5 border rounded-[2px] flex items-center justify-between gap-2 min-w-0 ${
                !item.armed
                  ? 'bg-amber-950/35 border-amber-500/80'
                  : item.tripping
                  ? 'bg-rose-950/45 border-rose-500/80'
                  : 'bg-[#0D131C] border-slate-800'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className={`${isTv ? 'text-xs' : 'text-[11px]'} font-semibold text-slate-100 truncate`}>
                  {item.label}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-300 truncate">
                  {item.liveValue} / Trip {item.setpoint}
                </div>
              </div>

              <button
                type="button"
                disabled={!bypassGuardOpen || blackout}
                onClick={() => onToggleInterlock(item.key)}
                className={`px-2.5 py-0.5 ${touchBtn} text-[10px] font-mono font-bold uppercase border rounded-[2px] shrink-0 transition-colors ${
                  !bypassGuardOpen || blackout
                    ? 'opacity-50 cursor-not-allowed bg-slate-900 border-slate-700 text-slate-300'
                    : item.armed
                    ? 'bg-emerald-950/50 hover:bg-emerald-900/50 border-emerald-500 text-emerald-200 cursor-pointer'
                    : 'bg-amber-600/35 hover:bg-amber-600/50 border-amber-400 text-amber-100 cursor-pointer'
                }`}
              >
                {item.armed ? 'ARMED' : 'BYPASS'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#080C12] border border-slate-800 rounded-[2px] p-2 space-y-1.5 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className={`${isTv ? 'text-sm' : 'text-xs'} font-semibold text-white truncate`}>
            Active Plant Faults
          </span>
          {campaignActive ? (
            <span className="text-[10px] font-mono text-emerald-300 uppercase shrink-0">
              ORGANIC WATCH
            </span>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenUtilities('endings')}
                className={`${touchBtn} px-1.5 text-[11px] font-mono font-semibold text-rose-300 hover:text-rose-200 cursor-pointer`}
              >
                Endings
              </button>
              <button
                type="button"
                onClick={() => onOpenUtilities('faults')}
                className={`flex items-center gap-1 ${touchBtn} px-1.5 text-[11px] font-mono font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer`}
              >
                <Wrench className="w-3 h-3" />
                <span>Fault Panel</span>
              </button>
            </div>
          )}
        </div>

        {activeFaults.length === 0 ? (
          <div className="text-[10px] font-mono text-emerald-300 bg-emerald-950/25 border border-emerald-800/60 px-2 py-1 rounded-[2px] truncate">
            TWR-1 STATUS: NO ACTIVE FAULTS
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {activeFaults.map((f) => (
              <button
                key={f.key}
                type="button"
                disabled={blackout}
                onClick={() => onOpenFaultRepair(f.key)}
                title={`Click to open interactive repair sequence for ${f.label}`}
                className={`flex items-center gap-1.5 ${touchBtn} text-[10px] font-mono text-rose-100 bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500 hover:border-rose-300 px-2 py-1 rounded-[2px] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors`}
              >
                <AlertTriangle className="w-3 h-3 text-rose-300 shrink-0" />
                <span>{f.label}</span>
                <span className="px-1 py-0.2 bg-cyan-500/25 border border-cyan-400/80 text-cyan-200 text-[9px] font-bold rounded-[1px]">
                  FIX
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] p-2 flex flex-col flex-1 min-h-0 min-w-0">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono pb-1.5 border-b border-slate-800 shrink-0 min-w-0">
          <span className="uppercase tracking-wider font-semibold text-slate-200 truncate">
            Recent TWR-1 Events
          </span>
          <button
            type="button"
            onClick={() => onOpenUtilities('logs')}
            className={`flex items-center gap-1 ${touchBtn} px-1.5 text-cyan-300 hover:text-cyan-200 shrink-0 cursor-pointer`}
          >
            <ScrollText className="w-3 h-3" />
            <span>Log ({logs.length})</span>
          </button>
        </div>

        <div className="mt-1.5 flex-1 overflow-y-auto space-y-1 pr-1 font-mono text-[11px]">
          {logs.slice(0, 6).map((entry) => (
            <div
              key={entry.id}
              className="flex items-start gap-1.5 leading-snug border-b border-slate-900/80 pb-1"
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
              <span className="text-slate-200 break-words">{entry.message}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
