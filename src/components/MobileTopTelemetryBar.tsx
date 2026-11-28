import React, { useState } from 'react';
import {
  BellOff,
  Bot,
  GraduationCap,
  LayoutGrid,
  MonitorSmartphone,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Waves,
  XCircle,
} from 'lucide-react';
import {
  AlarmStatus,
  DerivedReactorLimits,
  EndingSequence,
  ReactorState,
  SimSpeed,
} from '../simulation/pwrPhysics';

interface MobileTopTelemetryBarProps {
  state: ReactorState;
  derivedLimits: DerivedReactorLimits;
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
  alarms: AlarmStatus;
  ackedAlarms: Record<keyof AlarmStatus, boolean>;
  onMasterAck: () => void;
  muted: boolean;
  ambientHumMuted: boolean;
  onToggleMute: () => void;
  onToggleAmbientHum: () => void;
  onToggleCoverSound: () => void;
  activeFaultCount: number;
  deviceBadge: string;
  onOpenLayoutSettings: () => void;
  tutorialOpen: boolean;
  onToggleTutorial: () => void;
  onOpenSplash: () => void;
  onOpenUtilities: (tab?: 'faults' | 'endings' | 'logs' | 'presets') => void;
}

export const MobileTopTelemetryBar: React.FC<MobileTopTelemetryBarProps> = ({
  state,
  derivedLimits,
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
  alarms,
  ackedAlarms,
  onMasterAck,
  muted,
  ambientHumMuted,
  onToggleMute,
  onToggleAmbientHum,
  onToggleCoverSound,
  activeFaultCount,
  deviceBadge,
  onOpenLayoutSettings,
  tutorialOpen,
  onToggleTutorial,
  onOpenSplash,
  onOpenUtilities,
}) => {
  const [coverOpen, setCoverOpen] = useState(false);

  const displayTemp = state.coreOutletTemp + state.sensorOutletTempOffset;
  const displayPress = state.primaryPressure + state.sensorPressureOffset;

  const hasUnackedNonScram = (Object.keys(alarms) as (keyof AlarmStatus)[]).some(
    (k) => k !== 'scramActive' && alarms[k] !== 'ok' && !ackedAlarms[k]
  );

  const powerColor = state.coreFailed
    ? 'text-rose-400'
    : alarms.highFlux === 'red'
    ? 'text-rose-400'
    : alarms.highFlux === 'amber'
    ? 'text-amber-300'
    : 'text-cyan-300';

  const tempColor = state.coreFailed
    ? 'text-rose-400'
    : alarms.highTemp === 'red'
    ? 'text-rose-400'
    : alarms.highTemp === 'amber'
    ? 'text-amber-300'
    : 'text-amber-200';

  const pressColor = state.coreFailed
    ? 'text-rose-400'
    : alarms.overpressure === 'red'
    ? 'text-rose-400'
    : alarms.overpressure === 'amber'
    ? 'text-amber-300'
    : 'text-sky-300';

  const outText = state.coreFailed
    ? '0 MW'
    : state.electricalOutput >= 999.5
    ? `${(state.electricalOutput / 1000).toFixed(2)} GW`
    : `${state.electricalOutput.toFixed(0)} MW`;

  return (
    <header className="bg-[#0B1017] border-b border-slate-800 px-2.5 py-2 space-y-1.5 shrink-0 relative z-20 w-full max-w-full overflow-x-hidden">
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <div
            className={`w-1.5 h-6 rounded-[1px] shrink-0 ${
              state.coreFailed ? 'bg-rose-500' : 'bg-cyan-400'
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold tracking-wide text-white truncate">
                Toasts Web Reactor
              </span>
              <button
                type="button"
                onClick={onOpenLayoutSettings}
                className="px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase bg-cyan-950/60 border border-cyan-600/70 text-cyan-200 rounded-[2px] shrink-0 cursor-pointer"
                title="Active layout mode - tap to override"
              >
                {deviceBadge}
              </button>
            </div>
            <div className="text-[10px] font-mono leading-tight truncate">
              <span
                className={
                  state.coreFailed || state.scramActive
                    ? 'text-rose-400 font-semibold'
                    : simSpeed === 0
                    ? 'text-amber-300 font-semibold'
                    : 'text-emerald-400 font-semibold'
                }
              >
                {state.coreFailed
                  ? 'TWR-1: BREACHED'
                  : state.scramActive
                  ? 'TWR-1: SCRAM'
                  : simSpeed === 0
                  ? 'TWR-1: PAUSED'
                  : 'TWR-1: ONLINE'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onSetSimSpeed(simSpeed === 0 ? 1 : 0)}
            aria-label={simSpeed === 0 ? 'Resume simulation' : 'Pause simulation'}
            className={`min-h-[38px] min-w-[38px] px-2 flex items-center justify-center border rounded-[2px] cursor-pointer ${
              simSpeed === 0
                ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                : 'bg-[#121A24] border-slate-700 text-cyan-300'
            }`}
          >
            {simSpeed === 0 ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className={`min-h-[38px] min-w-[38px] px-2 flex items-center justify-center border rounded-[2px] cursor-pointer ${
              muted
                ? 'bg-slate-900 border-slate-700 text-slate-400'
                : 'bg-[#121A24] border-slate-700 text-cyan-300'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleAmbientHum}
            aria-label="Toggle ambient hum"
            title={ambientHumMuted ? 'Hum Muted' : 'Mute Ambient Hum'}
            className={`min-h-[38px] min-w-[38px] px-2 flex items-center justify-center border rounded-[2px] cursor-pointer ${
              ambientHumMuted
                ? 'bg-amber-600/30 border-amber-400 text-amber-100'
                : 'bg-[#121A24] border-slate-700 text-slate-300'
            }`}
          >
            <Waves className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTutorial}
            aria-label="Toggle tutorial"
            className={`min-h-[38px] min-w-[38px] px-2 flex items-center justify-center border rounded-[2px] cursor-pointer ${
              tutorialOpen
                ? 'bg-cyan-600 border-cyan-300 text-white'
                : 'bg-[#121A24] border-slate-700 text-cyan-300'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onOpenUtilities('faults')}
            aria-label="Open utilities"
            className={`min-h-[38px] min-w-[38px] px-2 flex items-center justify-center border rounded-[2px] relative cursor-pointer ${
              activeFaultCount > 0
                ? 'bg-amber-950/50 border-amber-500 text-amber-200'
                : 'bg-[#121A24] border-slate-700 text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {activeFaultCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1 text-[9px] font-mono font-bold bg-rose-600 text-white rounded-full">
                {activeFaultCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSplash}
            aria-label="Change mode"
            className="min-h-[38px] min-w-[38px] px-2 flex items-center justify-center bg-[#121A24] border border-slate-700 text-slate-200 rounded-[2px] cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1 font-mono tabular-nums">
        <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] px-1.5 py-1 text-center">
          <div className="text-[9px] uppercase text-slate-400">PWR</div>
          <div className={`text-xs font-bold ${powerColor}`}>
            {state.coreFailed ? '---' : `${state.thermalPower.toFixed(0)}%`}
          </div>
        </div>
        <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] px-1.5 py-1 text-center">
          <div className="text-[9px] uppercase text-slate-400">TEMP</div>
          <div className={`text-xs font-bold ${tempColor}`}>
            {state.coreFailed ? '---' : `${displayTemp.toFixed(0)}°C`}
          </div>
        </div>
        <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] px-1.5 py-1 text-center">
          <div className="text-[9px] uppercase text-slate-400">PRESS</div>
          <div className={`text-xs font-bold ${pressColor}`}>
            {state.coreFailed ? '---' : `${displayPress.toFixed(0)}b`}
          </div>
        </div>
        <div className="bg-[#070A0F] border border-slate-800 rounded-[2px] px-1.5 py-1 text-center">
          <div className="text-[9px] uppercase text-slate-400">OUT</div>
          <div className="text-xs font-bold text-emerald-300">{outText}</div>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onMasterAck}
          className={`flex-1 min-h-[44px] px-2 flex items-center justify-center gap-1 text-[11px] font-mono font-bold uppercase border rounded-[2px] cursor-pointer ${
            hasUnackedNonScram
              ? 'bg-amber-600/35 border-amber-400 text-amber-100'
              : 'bg-[#121A24] border-slate-700 text-slate-200'
          }`}
        >
          <BellOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="truncate">Master ACK</span>
        </button>

        <button
          type="button"
          disabled={state.coreFailed || endingSequence !== null}
          onClick={onToggleReactorAutoMode}
          className={`min-h-[44px] px-2.5 flex items-center justify-center gap-1 text-[11px] font-mono font-bold uppercase border rounded-[2px] cursor-pointer disabled:opacity-45 ${
            reactorAutoMode && !state.coreFailed
              ? 'bg-emerald-600/35 border-emerald-400 text-emerald-100'
              : 'bg-[#121A24] border-slate-700 text-slate-200'
          }`}
        >
          <Bot className="w-3.5 h-3.5 shrink-0" />
          <span>{reactorAutoMode ? 'AUTO' : 'MAN'}</span>
        </button>

        {state.coreFailed ? (
          <button
            type="button"
            onClick={onResetFromFailure}
            className="flex-1 min-h-[44px] px-2.5 flex items-center justify-center gap-1 text-[11px] font-mono font-bold uppercase bg-white text-rose-950 rounded-[2px] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore</span>
          </button>
        ) : endingSequence ? (
          <button
            type="button"
            onClick={onCancelEndingSequence}
            className="flex-1 min-h-[44px] px-2.5 flex items-center justify-center gap-1 text-[11px] font-mono font-bold uppercase bg-rose-950 border border-rose-400 text-rose-100 rounded-[2px] cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Abort</span>
          </button>
        ) : state.scramActive && canResetScram ? (
          <button
            type="button"
            onClick={onResetScram}
            className="flex-1 min-h-[44px] px-2.5 flex items-center justify-center gap-1 text-[11px] font-mono font-bold uppercase bg-emerald-600 border border-emerald-300 text-white rounded-[2px] cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Reset SCRAM</span>
          </button>
        ) : (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCoverOpen((v) => !v);
                onToggleCoverSound();
              }}
              className={`min-h-[44px] px-2 text-[10px] font-mono font-bold uppercase border rounded-[2px] cursor-pointer ${
                coverOpen
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                  : 'bg-slate-800 border-slate-600 text-slate-200'
              }`}
            >
              {coverOpen ? 'Open' : 'Guard'}
            </button>
            <button
              type="button"
              disabled={!coverOpen}
              onClick={() => {
                if (!coverOpen) return;
                onManualScram();
                setCoverOpen(false);
              }}
              className={`min-h-[44px] px-2.5 flex items-center gap-1 text-[11px] font-mono font-bold uppercase border rounded-[2px] ${
                coverOpen
                  ? 'bg-rose-600 border-rose-300 text-white cursor-pointer'
                  : 'bg-rose-950/40 border-rose-900/50 text-rose-300/60 cursor-not-allowed'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>SCRAM</span>
            </button>
          </div>
        )}
      </div>

      {derivedLimits.scramPower > 0 && state.scramActive && !state.coreFailed && (
        <div className="bg-rose-950/70 border border-rose-500/80 px-2 py-1 rounded-[2px] text-[10px] font-mono text-rose-100 truncate">
          SCRAM ACTIVE: {state.scramReason || 'PROTECTION TRIP'}
        </div>
      )}

      <span className="sr-only">
        <MonitorSmartphone className="w-3 h-3" />
      </span>
    </header>
  );
};
