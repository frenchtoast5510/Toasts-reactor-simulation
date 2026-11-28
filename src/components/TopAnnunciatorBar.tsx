import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  ShieldAlert,
  Pause,
  Play,
  SlidersHorizontal,
  GraduationCap,
  RotateCcw,
} from 'lucide-react';
import {
  AlarmSeverity,
  AlarmStatus,
  SimSpeed,
  formatSimClock,
} from '../simulation/pwrPhysics';

interface TopAnnunciatorBarProps {
  simTime: number;
  simSpeed: SimSpeed;
  onSetSimSpeed: (speed: SimSpeed) => void;
  onManualScram: () => void;
  onResetFromFailure: () => void;
  scramActive: boolean;
  scramReason: string | null;
  coreFailed: boolean;
  failureReason: string | null;
  alarms: AlarmStatus;
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onChangeVolume: (vol: number) => void;
  onToggleCoverSound: () => void;
  activeFaultCount: number;
  tutorialOpen: boolean;
  highlightScram: boolean;
  onToggleTutorial: () => void;
  onOpenUtilities: (tab?: 'faults' | 'logs' | 'presets') => void;
}

interface AlarmTileConfig {
  key: keyof AlarmStatus;
  label: string;
  severity: AlarmSeverity;
  activeText: string;
}

export const TopAnnunciatorBar: React.FC<TopAnnunciatorBarProps> = ({
  simTime,
  simSpeed,
  onSetSimSpeed,
  onManualScram,
  onResetFromFailure,
  scramActive,
  scramReason,
  coreFailed,
  failureReason,
  alarms,
  muted,
  volume,
  onToggleMute,
  onChangeVolume,
  onToggleCoverSound,
  activeFaultCount,
  tutorialOpen,
  highlightScram,
  onToggleTutorial,
  onOpenUtilities,
}) => {
  const [coverOpen, setCoverOpen] = useState(false);

  const tiles: AlarmTileConfig[] = [
    {
      key: 'highFlux',
      label: 'High Neutron Flux',
      severity: alarms.highFlux,
      activeText: coreFailed
        ? 'CORE BREACH'
        : alarms.highFlux === 'red'
        ? 'TRIP >118%'
        : 'HIGH >106%',
    },
    {
      key: 'highTemp',
      label: 'High Core Temp',
      severity: alarms.highTemp,
      activeText: coreFailed
        ? 'CLAD MELT'
        : alarms.highTemp === 'red'
        ? 'TRIP >345°C'
        : 'HIGH >332°C',
    },
    {
      key: 'overpressure',
      label: 'Primary Overpressure',
      severity: alarms.overpressure,
      activeText: coreFailed
        ? 'RUPTURE'
        : alarms.overpressure === 'red'
        ? 'TRIP >175 BAR'
        : 'PRESS DEV',
    },
    {
      key: 'lowFlow',
      label: 'Low Coolant Flow',
      severity: alarms.lowFlow,
      activeText: alarms.lowFlow === 'red' ? 'LOSS OF FLOW' : 'LOW FLOW',
    },
    {
      key: 'sgLowLevel',
      label: 'Steam Gen Low Level',
      severity: alarms.sgLowLevel,
      activeText: alarms.sgLowLevel === 'red' ? 'SG DRYOUT' : 'SG LEVEL LOW',
    },
    {
      key: 'safetyBypass',
      label: 'Auto Protection Bypass',
      severity: alarms.safetyBypass,
      activeText: 'INTERLOCK BYPASS',
    },
    {
      key: 'scramActive',
      label: coreFailed ? 'Core Failure Trip' : 'TWR-1 SCRAM Active',
      severity: alarms.scramActive,
      activeText: coreFailed ? 'CONTAINMENT LOSS' : 'UNIT TRIPPED',
    },
  ];

  const handleToggleCover = () => {
    if (coreFailed) return;
    setCoverOpen((o) => !o);
    onToggleCoverSound();
  };

  const handleScramClick = () => {
    if (!coverOpen || coreFailed) return;
    onManualScram();
    setCoverOpen(false);
  };

  return (
    <header className="bg-[#0B1017] border-b border-slate-800 px-3 py-2 space-y-1.5 shrink-0 relative z-20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-6 rounded-[1px] ${coreFailed ? 'bg-rose-500' : 'bg-cyan-500'}`}
              aria-hidden="true"
            />
            <div>
              <h1 className="text-sm font-bold tracking-wide text-slate-100 leading-tight whitespace-nowrap">
                Toasts Web Reactor
              </h1>
              <div className="text-[10px] font-mono text-slate-400 leading-tight">
                <span
                  className={
                    coreFailed || scramActive
                      ? 'text-rose-400 font-semibold'
                      : 'text-emerald-400'
                  }
                >
                  {coreFailed
                    ? 'TWR-1 STATUS: CONTAINMENT BREACH'
                    : scramActive
                    ? 'TWR-1 STATUS: SCRAM TRIPPED'
                    : simSpeed === 0
                    ? 'TWR-1 STATUS: PAUSED'
                    : 'TWR-1 STATUS: ONLINE'}
                </span>
              </div>
            </div>
          </div>

          <div className="nameplate-engraved border border-slate-600/80 px-2.5 py-1 rounded-[2px] flex items-center gap-2 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400/70" aria-hidden="true" />
            <span className="text-[10px] font-mono font-semibold tracking-widest uppercase text-slate-200 whitespace-nowrap">
              UNIT: TWR-1 PRESSURIZED WATER REACTOR SIMULATION
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400/70" aria-hidden="true" />
          </div>

          <div className="bg-[#070A0F] border border-slate-800 px-2.5 py-0.5 rounded-[2px] shrink-0">
            <div className="text-[9px] font-mono uppercase tracking-wider text-slate-500">
              {coreFailed ? 'Battery Bus Clock' : 'TWR-1 Uptime'}
            </div>
            <div className="text-sm font-mono font-semibold tabular-nums text-cyan-300 leading-tight">
              T+{formatSimClock(simTime)}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center bg-[#070A0F] border border-slate-800 p-0.5 rounded-[2px]"
            role="group"
            aria-label="Simulation speed"
          >
            <button
              type="button"
              onClick={() => onSetSimSpeed(0)}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                simSpeed === 0
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Pause className="w-3 h-3" />
              <span>Pause</span>
            </button>
            {([0.25, 0.5, 1, 2] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onSetSimSpeed(spd)}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  simSpeed === spd
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {spd === 1 && <Play className="w-2.5 h-2.5" />}
                <span>{spd}x</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 bg-[#070A0F] border border-slate-800 px-2 py-1 rounded-[2px]">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute control room audio' : 'Mute control room audio'}
              className={`flex items-center gap-1 text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                muted ? 'text-slate-400 hover:text-slate-200' : 'text-cyan-300 hover:text-cyan-200'
              }`}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{muted ? 'Muted' : 'Audio'}</span>
            </button>
            <input
              type="range"
              aria-label="Master audio volume"
              min={0}
              max={100}
              step={5}
              value={Math.round(volume * 100)}
              onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
              className="pwr-slider w-14"
            />
          </div>

          <button
            type="button"
            onClick={onToggleTutorial}
            title="Launch interactive step-by-step TWR-1 operator tutorial"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-semibold border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tutorialOpen
                ? 'bg-cyan-600 text-white border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                : 'bg-cyan-950/60 hover:bg-cyan-900/70 text-cyan-200 border-cyan-500/70'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Tutorial</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenUtilities('faults')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-medium border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeFaultCount > 0
                ? 'bg-amber-950/50 border-amber-500/70 text-amber-200 hover:bg-amber-900/50'
                : 'bg-[#121A24] hover:bg-[#192433] text-slate-200 border-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              {activeFaultCount > 0 ? `Utilities (${activeFaultCount} Fault)` : 'Utilities & Logs'}
            </span>
          </button>

          <div
            className={`flex items-center bg-[#070A0F] border rounded-[2px] p-0.5 gap-1 transition-all ${
              highlightScram
                ? 'border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.45)]'
                : 'border-rose-900/70'
            }`}
          >
            <button
              type="button"
              disabled={coreFailed}
              onClick={handleToggleCover}
              className={`px-2 py-1 text-[10px] font-mono uppercase tracking-wider rounded-[2px] border transition-colors whitespace-nowrap shrink-0 ${
                coreFailed
                  ? 'opacity-40 cursor-not-allowed bg-slate-900 border-slate-800 text-slate-500'
                  : coverOpen
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 cursor-pointer'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 cursor-pointer'
              }`}
            >
              {coverOpen ? 'Cover Open' : 'Lift Guard'}
            </button>

            <button
              type="button"
              onClick={handleScramClick}
              disabled={!coverOpen || coreFailed}
              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold uppercase tracking-wider rounded-[2px] border transition-all whitespace-nowrap shrink-0 ${
                coverOpen && !coreFailed
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400 shadow-[0_0_12px_rgba(225,29,72,0.55)] cursor-pointer'
                  : 'bg-rose-950/40 text-rose-400/50 border-rose-900/40 cursor-not-allowed'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>SCRAM</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
        {tiles.map((tile) => {
          const isRed = tile.severity === 'red';
          const isAmber = tile.severity === 'amber';
          return (
            <div
              key={tile.key}
              role="status"
              aria-live={isRed ? 'assertive' : 'polite'}
              className={`px-2 py-1 border rounded-[2px] flex flex-col justify-between transition-colors ${
                isRed
                  ? 'animate-alarm-red border-rose-500'
                  : isAmber
                  ? 'animate-alarm-amber border-amber-500'
                  : 'bg-[#090D13] border-slate-800/90 text-slate-500'
              }`}
            >
              <div className="text-[10px] font-semibold tracking-wide leading-tight truncate">
                {tile.label}
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[9px] font-mono tabular-nums">
                <span>{isRed ? 'ALARM' : isAmber ? 'WARN' : 'NOMINAL'}</span>
                <span className="truncate ml-1">
                  {tile.severity === 'ok' ? 'CLEAR' : tile.activeText}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {coreFailed ? (
        <div className="bg-rose-950/85 border-2 border-rose-400 px-3 py-1.5 rounded-[2px] flex flex-wrap items-center justify-between gap-2 text-xs font-mono shadow-[0_0_24px_rgba(244,63,94,0.45)]">
          <div className="flex items-center gap-2 text-white font-bold tracking-wide">
            <ShieldAlert className="w-4 h-4 text-rose-300 shrink-0" />
            <span>
              REACTOR CORE FAILURE — CONTAINMENT BREACH ({failureReason})
            </span>
          </div>
          <button
            type="button"
            onClick={onResetFromFailure}
            className="flex items-center gap-1.5 px-3 py-1 bg-white text-rose-950 hover:bg-rose-100 font-bold uppercase tracking-wider rounded-[2px] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Simulation</span>
          </button>
        </div>
      ) : (
        scramActive && (
          <div className="bg-rose-950/60 border border-rose-500/70 px-2.5 py-1 rounded-[2px] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
            <div className="flex items-center gap-1.5 text-rose-200 font-semibold">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>TWR-1 SCRAM ACTIVE: {scramReason || 'PROTECTION TRIP'}</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenUtilities('presets')}
              className="text-rose-200 underline hover:text-white cursor-pointer"
            >
              Open Presets to Reset Unit
            </button>
          </div>
        )
      )}
    </header>
  );
};
