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
  BellOff,
  LayoutGrid,
  ShieldCheck,
  Bot,
  XCircle,
  Waves,
} from 'lucide-react';
import {
  AlarmSeverity,
  AlarmStatus,
  DerivedReactorLimits,
  EndingSequence,
  SimSpeed,
  formatSimClock,
} from '../simulation/pwrPhysics';

interface TopAnnunciatorBarProps {
  simTime: number;
  simSpeed: SimSpeed;
  onSetSimSpeed: (speed: SimSpeed) => void;
  reactorAutoMode: boolean;
  onToggleReactorAutoMode: () => void;
  endingSequence: EndingSequence;
  onCancelEndingSequence: () => void;
  onManualScram: () => void;
  onResetScram: () => void;
  canResetScram: boolean;
  onResetFromFailure: () => void;
  scramActive: boolean;
  scramReason: string | null;
  coreFailed: boolean;
  failureReason: string | null;
  alarms: AlarmStatus;
  mutedAlarms: Record<keyof AlarmStatus, boolean>;
  ackedAlarms: Record<keyof AlarmStatus, boolean>;
  onToggleAlarmMute: (key: keyof AlarmStatus) => void;
  onMasterAck: () => void;
  muted: boolean;
  ambientHumMuted: boolean;
  volume: number;
  onToggleMute: () => void;
  onToggleAmbientHum: () => void;
  onChangeVolume: (vol: number) => void;
  onToggleCoverSound: () => void;
  activeFaultCount: number;
  derivedLimits: DerivedReactorLimits;
  tutorialOpen: boolean;
  highlightScram: boolean;
  onToggleTutorial: () => void;
  onOpenSplash: () => void;
  onOpenUtilities: (tab?: 'faults' | 'endings' | 'logs' | 'presets') => void;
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
  reactorAutoMode,
  onToggleReactorAutoMode,
  endingSequence,
  onCancelEndingSequence,
  onManualScram,
  onResetScram,
  canResetScram,
  onResetFromFailure,
  scramActive,
  scramReason,
  coreFailed,
  failureReason,
  alarms,
  mutedAlarms,
  ackedAlarms,
  onToggleAlarmMute,
  onMasterAck,
  muted,
  ambientHumMuted,
  volume,
  onToggleMute,
  onToggleAmbientHum,
  onChangeVolume,
  onToggleCoverSound,
  activeFaultCount,
  derivedLimits,
  tutorialOpen,
  highlightScram,
  onToggleTutorial,
  onOpenSplash,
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
        ? `TRIP >=${derivedLimits.scramPower}%`
        : `OUT OF BAND`,
    },
    {
      key: 'highTemp',
      label: 'High Core Temp',
      severity: alarms.highTemp,
      activeText: coreFailed
        ? 'CLAD MELT'
        : alarms.highTemp === 'red'
        ? `TRIP >=${derivedLimits.scramTemp}°C`
        : `TEMP DEV`,
    },
    {
      key: 'overpressure',
      label: 'Primary Pressure',
      severity: alarms.overpressure,
      activeText: coreFailed
        ? 'RUPTURE'
        : alarms.overpressure === 'red'
        ? `TRIP >=${derivedLimits.scramPressure} BAR`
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

  const hasUnackedNonScram = tiles.some(
    (t) =>
      t.key !== 'scramActive' &&
      t.severity !== 'ok' &&
      !ackedAlarms[t.key]
  );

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
    <header className="bg-[#0B1017] border-b border-slate-800 px-3 py-2 space-y-1.5 shrink-0 relative z-20 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <div
              className={`w-2 h-6 rounded-[1px] ${coreFailed ? 'bg-rose-500' : 'bg-cyan-400'}`}
              aria-hidden="true"
            />
            <div>
              <h1 className="text-sm font-bold tracking-wide text-white leading-tight whitespace-nowrap">
                Toasts Web Reactor
              </h1>
              <div className="text-[11px] font-mono leading-tight">
                <span
                  className={
                    coreFailed || scramActive
                      ? 'text-rose-400 font-semibold'
                      : simSpeed === 0
                      ? 'text-amber-300 font-semibold'
                      : 'text-emerald-400 font-semibold'
                  }
                >
                  {coreFailed
                    ? 'TWR-1: CONTAINMENT BREACH'
                    : scramActive
                    ? 'TWR-1: SCRAM TRIPPED'
                    : simSpeed === 0
                    ? 'TWR-1: PAUSED'
                    : 'TWR-1: ONLINE'}
                </span>
              </div>
            </div>
          </div>

          <div className="hidden 2xl:flex nameplate-engraved border border-slate-600/80 px-2.5 py-1 rounded-[2px] items-center gap-2 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/80" aria-hidden="true" />
            <span className="text-[10px] font-mono font-semibold tracking-wider uppercase text-slate-200 whitespace-nowrap">
              UNIT: TWR-1 PRESSURIZED WATER REACTOR SIMULATION
            </span>
          </div>

          <div className="bg-[#070A0F] border border-slate-700 px-2 py-1 rounded-[2px] shrink-0">
            <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400">
              {coreFailed ? 'Battery Bus' : 'TWR-1 Uptime'}
            </div>
            <div className="text-xs font-mono font-bold tabular-nums text-cyan-300 leading-tight">
              T+{formatSimClock(simTime)}
            </div>
          </div>

          <button
            type="button"
            disabled={coreFailed || endingSequence !== null}
            onClick={onToggleReactorAutoMode}
            title="Toggle Reactor Auto Mode supervisory controller (controls rods, pump, pressurizer, and turbine load matching)"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wide border rounded-[2px] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              reactorAutoMode && !coreFailed
                ? 'bg-emerald-600/35 hover:bg-emerald-600/45 border-emerald-400 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                : 'bg-[#121A24] hover:bg-[#192433] border-slate-600 text-slate-200'
            }`}
          >
            <Bot className={`w-3.5 h-3.5 ${reactorAutoMode ? 'text-emerald-300' : 'text-slate-400'}`} />
            <span>REACTOR AUTO: {reactorAutoMode ? 'AUTO-PILOT' : 'MANUAL'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSplash}
            title="Switch startup scenario or open main menu"
            className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-mono font-medium bg-[#121A24] hover:bg-[#192433] text-slate-200 border border-slate-700 rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" />
            <span>Change Mode</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <div
            className="flex items-center bg-[#070A0F] border border-slate-700 p-0.5 rounded-[2px]"
            role="group"
            aria-label="Simulation speed"
          >
            <button
              type="button"
              onClick={() => onSetSimSpeed(0)}
              title="Pause / Resume (Spacebar)"
              className={`flex items-center gap-1 px-1.5 py-1 text-[11px] font-mono font-semibold rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                simSpeed === 0
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60'
                  : 'text-slate-300 hover:text-white border border-transparent'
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
                className={`flex items-center gap-1 px-1.5 py-1 text-[11px] font-mono font-semibold rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  simSpeed === spd
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60'
                    : 'text-slate-300 hover:text-white border border-transparent'
                }`}
              >
                {spd === 1 && <Play className="w-2.5 h-2.5" />}
                <span>{spd}x</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-[#070A0F] border border-slate-700 px-2 py-1 rounded-[2px]">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute control room audio' : 'Mute control room audio'}
              className={`flex items-center gap-1 text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              className="pwr-slider w-11"
            />
          </div>

          <button
            type="button"
            onClick={onToggleAmbientHum}
            title="Mute continuous core, pump, turbine & valve hum while keeping alarms, clicks, and chimes active"
            className={`flex items-center gap-1 px-2 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wide border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              ambientHumMuted
                ? 'bg-amber-600/30 hover:bg-amber-600/40 border-amber-400 text-amber-100'
                : 'bg-[#121A24] hover:bg-[#192433] border-slate-700 text-slate-300'
            }`}
          >
            <Waves className={`w-3.5 h-3.5 ${ambientHumMuted ? 'text-amber-300' : 'text-cyan-400'}`} />
            <span>{ambientHumMuted ? 'HUM MUTED' : 'MUTE AMBIENT HUM'}</span>
          </button>

          <button
            type="button"
            onClick={onMasterAck}
            title="Silence all non-SCRAM active alarms and stop flashing (Shortcut: M)"
            className={`flex items-center gap-1 px-2 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wide border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              hasUnackedNonScram
                ? 'bg-amber-600/35 hover:bg-amber-500/45 border-amber-400 text-amber-100 shadow-[0_0_10px_rgba(245,158,11,0.35)]'
                : 'bg-[#121A24] hover:bg-[#192433] border-slate-700 text-slate-300'
            }`}
          >
            <BellOff className="w-3.5 h-3.5 text-amber-300" />
            <span>Master ACK</span>
          </button>

          <button
            type="button"
            onClick={onToggleTutorial}
            title="Launch interactive step-by-step TWR-1 operator tutorial"
            className={`flex items-center gap-1 px-2 py-1.5 text-[11px] font-mono font-semibold border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            className={`flex items-center gap-1 px-2 py-1.5 text-[11px] font-mono font-medium border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeFaultCount > 0
                ? 'bg-amber-950/50 border-amber-500/70 text-amber-200 hover:bg-amber-900/50'
                : 'bg-[#121A24] hover:bg-[#192433] text-slate-200 border-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              {activeFaultCount > 0 ? `Utilities (${activeFaultCount})` : 'Utilities & Endings'}
            </span>
          </button>

          <div
            className={`flex items-center bg-[#070A0F] border rounded-[2px] p-0.5 gap-1 transition-all shrink-0 ${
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
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100 cursor-pointer'
                  : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 cursor-pointer'
              }`}
            >
              {coverOpen ? 'Open' : 'Guard'}
            </button>

            <button
              type="button"
              onClick={handleScramClick}
              disabled={!coverOpen || coreFailed}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-bold uppercase tracking-wider rounded-[2px] border transition-all whitespace-nowrap shrink-0 ${
                coverOpen && !coreFailed
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-300 shadow-[0_0_12px_rgba(225,29,72,0.55)] cursor-pointer'
                  : 'bg-rose-950/40 text-rose-300/60 border-rose-900/50 cursor-not-allowed'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>SCRAM</span>
            </button>

            <button
              type="button"
              onClick={onResetScram}
              disabled={!scramActive || !canResetScram || coreFailed}
              title={
                !scramActive
                  ? 'No active SCRAM trip'
                  : canResetScram
                  ? 'Clear SCRAM trip latch so rods can be withdrawn'
                  : 'Cannot reset SCRAM while trip conditions remain active'
              }
              className={`flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-bold uppercase tracking-wider rounded-[2px] border transition-all whitespace-nowrap shrink-0 ${
                scramActive && canResetScram && !coreFailed
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.5)] cursor-pointer'
                  : scramActive && !coreFailed
                  ? 'bg-amber-950/50 text-amber-300/75 border-amber-700/60 cursor-not-allowed'
                  : 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Reset SCRAM</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 min-w-0">
        {tiles.map((tile) => {
          const isRed = tile.severity === 'red';
          const isAmber = tile.severity === 'amber';
          const isAcked = tile.key !== 'scramActive' && ackedAlarms[tile.key];
          const isTileMuted = mutedAlarms[tile.key] || isAcked;

          let tileClass = 'bg-[#090D13] border-slate-800 text-slate-400';
          if (isRed) {
            tileClass = isAcked
              ? 'bg-rose-950/75 border-rose-400 text-rose-100'
              : 'animate-alarm-red border-rose-500';
          } else if (isAmber) {
            tileClass = isAcked
              ? 'bg-amber-950/65 border-amber-400 text-amber-100'
              : 'animate-alarm-amber border-amber-500';
          }

          return (
            <div
              key={tile.key}
              role="status"
              aria-live={isRed ? 'assertive' : 'polite'}
              className={`px-2 py-1.5 border rounded-[2px] flex flex-col justify-between transition-colors min-w-0 ${tileClass}`}
            >
              <div className="flex items-center justify-between gap-1 min-w-0">
                <span className="text-[11px] font-semibold tracking-wide leading-tight truncate">
                  {tile.label}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleAlarmMute(tile.key)}
                  title={
                    isTileMuted
                      ? `Unmute ${tile.label} audio`
                      : `Silence ${tile.label} audio`
                  }
                  aria-label={
                    isTileMuted
                      ? `Unmute ${tile.label} alarm`
                      : `Mute ${tile.label} alarm`
                  }
                  className={`p-0.5 rounded-[2px] border shrink-0 cursor-pointer transition-colors ${
                    mutedAlarms[tile.key]
                      ? 'bg-slate-900/90 border-slate-600 text-amber-300'
                      : 'bg-black/25 border-transparent hover:border-slate-600 text-slate-300 hover:text-white'
                  }`}
                >
                  {isTileMuted ? (
                    <VolumeX className="w-3 h-3" />
                  ) : (
                    <Volume2 className="w-3 h-3" />
                  )}
                </button>
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[10px] font-mono tabular-nums">
                <span>
                  {isRed
                    ? isAcked
                      ? 'ACK'
                      : 'ALARM'
                    : isAmber
                    ? isAcked
                      ? 'ACK'
                      : 'WARN'
                    : 'NOMINAL'}
                </span>
                <span className="truncate ml-1">
                  {tile.severity === 'ok' ? 'CLEAR' : tile.activeText}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {coreFailed ? (
        <div className="bg-rose-950/90 border-2 border-rose-400 px-3 py-1.5 rounded-[2px] flex flex-wrap items-center justify-between gap-2 text-xs font-mono shadow-[0_0_24px_rgba(244,63,94,0.45)]">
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
            <span>Restore Dead Reactor</span>
          </button>
        </div>
      ) : endingSequence ? (
        <div className="bg-rose-950/85 border border-rose-400 px-3 py-1 rounded-[2px] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-1.5 text-rose-100 font-bold">
            <ShieldAlert className="w-4 h-4 text-rose-300 shrink-0" />
            <span>
              AUTOMATED ENDING SEQUENCE IN PROGRESS:{' '}
              {endingSequence === 'meltdown'
                ? 'THERMAL CORE MELTDOWN'
                : 'PRIMARY CONTAINMENT PRESSURE BLOWOUT'}
            </span>
          </div>
          <button
            type="button"
            onClick={onCancelEndingSequence}
            className="flex items-center gap-1 px-2.5 py-0.5 bg-slate-900 hover:bg-slate-800 border border-rose-300 text-rose-100 font-semibold rounded-[2px] cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Abort Sequence</span>
          </button>
        </div>
      ) : (
        scramActive && (
          <div className="bg-rose-950/65 border border-rose-500/80 px-3 py-1 rounded-[2px] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex items-center gap-1.5 text-rose-100 font-semibold">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>TWR-1 SCRAM ACTIVE: {scramReason || 'PROTECTION TRIP'}</span>
            </div>
            <span className="text-rose-200">
              {canResetScram
                ? 'Trip conditions cleared. Click Reset SCRAM in top bar to resume rod control.'
                : 'Stabilize power/temp/pressure below trip thresholds to unlock Reset SCRAM.'}
            </span>
          </div>
        )
      )}
    </header>
  );
};
