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
  Monitor,
  Coins,
} from 'lucide-react';
import {
  AlarmSeverity,
  AlarmStatus,
  DerivedReactorLimits,
  EndingSequence,
  SimSpeed,
  formatSimClock,
} from '../simulation/pwrPhysics';
import { DeviceLayout, LayoutPreference } from '../utils/deviceLayout';
import { UtilitiesTab } from './UtilitiesDrawer';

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
  onOpenUtilities: (tab?: UtilitiesTab) => void;
  deviceLayout: DeviceLayout;
  layoutPreference: LayoutPreference;
  onOpenLayoutSelector: () => void;
  campaignActive?: boolean;
  credits?: number;
  telemetrySummary: {
    thermalPower: number;
    coreOutletTemp: number;
    primaryPressure: number;
    electricalOutput: number;
  };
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
  deviceLayout,
  layoutPreference,
  onOpenLayoutSelector,
  campaignActive = false,
  credits = 0,
  telemetrySummary,
}) => {
  const [coverOpen, setCoverOpen] = useState(false);

  const isMobile = deviceLayout === 'mobile';
  const isTouch = deviceLayout === 'mobile' || deviceLayout === 'tablet';
  const isTv = deviceLayout === 'tv';

  const tiles: AlarmTileConfig[] = [
    {
      key: 'highFlux',
      label: 'High Neutron Flux',
      severity: alarms.highFlux,
      activeText: coreFailed
        ? 'CORE BREACH'
        : alarms.highFlux === 'red'
        ? `TRIP >=${derivedLimits.scramPower}%`
        : 'OUT OF BAND',
    },
    {
      key: 'highTemp',
      label: 'High Core Temp',
      severity: alarms.highTemp,
      activeText: coreFailed
        ? 'CLAD MELT'
        : alarms.highTemp === 'red'
        ? `TRIP >=${derivedLimits.scramTemp}°C`
        : 'TEMP DEV',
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

  const activeTiles = tiles.filter((t) => t.severity !== 'ok');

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

  const layoutBadgeText = `${layoutPreference === 'auto' ? 'AUTO' : 'SET'}: ${deviceLayout.toUpperCase()}`;

  const powerOutStr =
    telemetrySummary.electricalOutput >= 1000
      ? `${(telemetrySummary.electricalOutput / 1000).toFixed(2)} GW`
      : `${telemetrySummary.electricalOutput.toFixed(0)} MW`;

  return (
    <header
      className={`bg-[#0B1017] border-b border-slate-800 shrink-0 relative z-20 min-w-0 ${
        isTv ? 'px-4 py-2.5 space-y-2' : isMobile ? 'px-2 py-2 space-y-1.5' : 'px-3 py-2 space-y-1.5'
      }`}
    >
      {isMobile ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <div
                className={`w-1.5 h-6 rounded-[1px] shrink-0 ${
                  coreFailed ? 'bg-rose-500' : 'bg-cyan-400'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h1 className="text-xs font-bold tracking-wide text-white leading-tight truncate">
                  Toasts Web Reactor
                </h1>
                <div className="text-[10px] font-mono leading-tight truncate">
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
                      ? 'TWR-1: BREACH'
                      : scramActive
                      ? 'TWR-1: SCRAM'
                      : simSpeed === 0
                      ? 'TWR-1: PAUSED'
                      : 'TWR-1: ONLINE'}
                  </span>
                  <span className="text-slate-400"> · T+{formatSimClock(simTime)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {campaignActive && (
                <button
                  type="button"
                  onClick={() => onOpenUtilities('career')}
                  aria-label="Open Career and Upgrades"
                  className="min-h-[44px] px-2 text-[10px] font-mono font-bold tabular-nums bg-[#121A24] border border-amber-500/60 text-amber-200 rounded-[2px] flex items-center gap-1 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{credits.toLocaleString()}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenLayoutSelector}
                title="Change display layout profile"
                className="min-h-[44px] px-2 text-[10px] font-mono font-bold uppercase bg-[#121A24] hover:bg-[#192433] border border-cyan-500/60 text-cyan-200 rounded-[2px] flex items-center gap-1 cursor-pointer"
              >
                <Monitor className="w-3.5 h-3.5 text-cyan-400" />
                <span>{layoutBadgeText}</span>
              </button>
              <button
                type="button"
                onClick={onOpenSplash}
                aria-label="Change Mode"
                className="min-h-[44px] min-w-[44px] px-2 bg-[#121A24] border border-slate-700 rounded-[2px] text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <LayoutGrid className="w-4 h-4 text-cyan-400" />
              </button>
              <button
                type="button"
                onClick={() => onOpenUtilities(campaignActive ? 'career' : 'faults')}
                aria-label="Utilities and Endings"
                className={`min-h-[44px] min-w-[44px] px-2 border rounded-[2px] flex items-center justify-center gap-1 text-[10px] font-mono font-bold cursor-pointer ${
                  activeFaultCount > 0
                    ? 'bg-amber-950/60 border-amber-500 text-amber-200'
                    : 'bg-[#121A24] border-slate-700 text-slate-200'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
                {activeFaultCount > 0 && <span>{activeFaultCount}</span>}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 bg-[#070A0F] border border-slate-800 rounded-[2px] p-1 font-mono tabular-nums text-center">
            <div className="px-1 py-0.5 border-r border-slate-800">
              <div className="text-[9px] uppercase text-slate-400">Power</div>
              <div className="text-xs font-bold text-cyan-300">
                {telemetrySummary.thermalPower.toFixed(1)}%
              </div>
            </div>
            <div className="px-1 py-0.5 border-r border-slate-800">
              <div className="text-[9px] uppercase text-slate-400">Core Temp</div>
              <div className="text-xs font-bold text-amber-300">
                {telemetrySummary.coreOutletTemp.toFixed(0)}°C
              </div>
            </div>
            <div className="px-1 py-0.5 border-r border-slate-800">
              <div className="text-[9px] uppercase text-slate-400">Press</div>
              <div className="text-xs font-bold text-sky-300">
                {telemetrySummary.primaryPressure.toFixed(0)}b
              </div>
            </div>
            <div className="px-1 py-0.5">
              <div className="text-[9px] uppercase text-slate-400">Output</div>
              <div className="text-xs font-bold text-emerald-300">{powerOutStr}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <div
              className="flex items-center bg-[#070A0F] border border-slate-700 p-0.5 rounded-[2px]"
              role="group"
              aria-label="Simulation speed"
            >
              {([0, 0.5, 1, 2] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSetSimSpeed(spd)}
                  className={`min-h-[44px] px-2 text-[11px] font-mono font-semibold rounded-[2px] cursor-pointer ${
                    simSpeed === spd
                      ? spd === 0
                        ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60'
                        : 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60'
                      : 'text-slate-300 border border-transparent'
                  }`}
                >
                  {spd === 0 ? 'Pause' : `${spd}x`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className={`min-h-[44px] min-w-[44px] px-2 border rounded-[2px] flex items-center justify-center cursor-pointer ${
                muted
                  ? 'bg-slate-900 border-slate-700 text-slate-400'
                  : 'bg-[#121A24] border-slate-600 text-cyan-300'
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleTutorial}
              aria-label="Toggle tutorial"
              className={`min-h-[44px] min-w-[44px] px-2 border rounded-[2px] flex items-center justify-center cursor-pointer ${
                tutorialOpen
                  ? 'bg-cyan-600 text-white border-cyan-300'
                  : 'bg-cyan-950/60 text-cyan-200 border-cyan-500/70'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onMasterAck}
              className={`min-h-[44px] px-2.5 text-[11px] font-mono font-bold uppercase border rounded-[2px] flex items-center gap-1 cursor-pointer ${
                hasUnackedNonScram
                  ? 'bg-amber-600/35 border-amber-400 text-amber-100'
                  : 'bg-[#121A24] border-slate-700 text-slate-300'
              }`}
            >
              <BellOff className="w-3.5 h-3.5 text-amber-300" />
              <span>ACK</span>
            </button>

            <div
              className={`flex items-center bg-[#070A0F] border rounded-[2px] p-0.5 gap-1 ml-auto ${
                highlightScram ? 'border-cyan-400 ring-2 ring-cyan-400' : 'border-rose-900/70'
              }`}
            >
              <button
                type="button"
                disabled={coreFailed}
                onClick={handleToggleCover}
                className={`min-h-[44px] px-2 text-[10px] font-mono uppercase rounded-[2px] border cursor-pointer disabled:opacity-40 ${
                  coverOpen
                    ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                    : 'bg-slate-800 border-slate-600 text-slate-200'
                }`}
              >
                {coverOpen ? 'Open' : 'Guard'}
              </button>
              <button
                type="button"
                onClick={handleScramClick}
                disabled={!coverOpen || coreFailed}
                className={`min-h-[44px] px-2.5 text-[11px] font-mono font-bold uppercase rounded-[2px] border flex items-center gap-1 ${
                  coverOpen && !coreFailed
                    ? 'bg-rose-600 text-white border-rose-300 cursor-pointer'
                    : 'bg-rose-950/40 text-rose-300/60 border-rose-900/50 cursor-not-allowed'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>SCRAM</span>
              </button>
              {scramActive && (
                <button
                  type="button"
                  onClick={onResetScram}
                  disabled={!canResetScram || coreFailed}
                  className={`min-h-[44px] px-2 text-[10px] font-mono font-bold uppercase rounded-[2px] border ${
                    canResetScram && !coreFailed
                      ? 'bg-emerald-600 text-white border-emerald-300 cursor-pointer'
                      : 'bg-amber-950/50 text-amber-300/75 border-amber-700/60 cursor-not-allowed'
                  }`}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {activeTiles.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {activeTiles.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => onToggleAlarmMute(t.key)}
                  className={`px-2 py-1 text-[10px] font-mono font-semibold border rounded-[2px] flex items-center gap-1 cursor-pointer ${
                    t.severity === 'red'
                      ? 'bg-rose-950/80 border-rose-500 text-rose-100'
                      : 'bg-amber-950/75 border-amber-500 text-amber-100'
                  }`}
                >
                  <span>{t.label}: {t.activeText}</span>
                  {mutedAlarms[t.key] && <VolumeX className="w-3 h-3 text-amber-300" />}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <div className="flex items-center gap-2 shrink-0">
                <div
                  className={`w-2 ${isTv ? 'h-8' : 'h-6'} rounded-[1px] ${
                    coreFailed ? 'bg-rose-500' : 'bg-cyan-400'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <h1
                    className={`font-bold tracking-wide text-white leading-tight whitespace-nowrap ${
                      isTv ? 'text-lg' : 'text-sm'
                    }`}
                  >
                    Toasts Web Reactor
                  </h1>
                  <div className={`font-mono leading-tight ${isTv ? 'text-xs' : 'text-[11px]'}`}>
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

              <div className="hidden 2xl:flex nameplate-engraved border border-slate-600/80 px-2.5 py-1 rounded-[2px] items-center shrink-0">
                <span className="text-[10px] font-mono font-semibold tracking-wider uppercase text-slate-200 whitespace-nowrap">
                  UNIT: TWR-1 PRESSURIZED WATER REACTOR SIMULATION
                </span>
              </div>

              <div className="bg-[#070A0F] border border-slate-700 px-2 py-1 rounded-[2px] shrink-0">
                <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400">
                  {coreFailed ? 'Battery Bus' : 'TWR-1 Uptime'}
                </div>
                <div
                  className={`font-mono font-bold tabular-nums text-cyan-300 leading-tight ${
                    isTv ? 'text-sm' : 'text-xs'
                  }`}
                >
                  T+{formatSimClock(simTime)}
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenLayoutSelector}
                title="Active display layout profile (click to change in Utilities)"
                className={`flex items-center gap-1 px-2 font-mono font-bold uppercase border rounded-[2px] bg-[#09121B] hover:bg-[#111E2D] border-cyan-500/60 text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isTouch ? 'min-h-[44px] py-2 text-xs' : isTv ? 'py-2 text-xs' : 'py-1.5 text-[11px]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5 text-cyan-400" />
                <span>{layoutBadgeText}</span>
              </button>

              {!campaignActive && (
                <button
                  type="button"
                  disabled={coreFailed || endingSequence !== null}
                  onClick={onToggleReactorAutoMode}
                  title="Toggle Reactor Auto-Pilot supervisory controller"
                  className={`flex items-center gap-1 px-2 font-mono font-bold uppercase tracking-wide border rounded-[2px] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    isTouch ? 'min-h-[44px] py-2 text-xs' : isTv ? 'py-2 text-xs' : 'py-1.5 text-[11px]'
                  } ${
                    reactorAutoMode && !coreFailed
                      ? 'bg-emerald-600/35 hover:bg-emerald-600/45 border-emerald-400 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                      : 'bg-[#121A24] hover:bg-[#192433] border-slate-600 text-slate-200'
                  }`}
                >
                  <Bot className={`w-3.5 h-3.5 ${reactorAutoMode ? 'text-emerald-300' : 'text-slate-400'}`} />
                  <span>{reactorAutoMode ? 'AUTO-PILOT' : 'MANUAL'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSplash}
                title="Switch Arcade or Campaign mode"
                className={`flex items-center gap-1 px-2 font-mono font-medium bg-[#121A24] hover:bg-[#192433] text-slate-200 border border-slate-700 rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isTouch ? 'min-h-[44px] py-2 text-xs' : isTv ? 'py-2 text-xs' : 'py-1.5 text-[11px]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" />
                <span>Modes</span>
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
                  className={`flex items-center gap-1 px-1.5 font-mono font-semibold rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isTouch ? 'min-h-[44px] py-1.5 text-xs' : isTv ? 'py-1.5 text-xs' : 'py-1 text-[11px]'
                  } ${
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
                    className={`flex items-center gap-1 px-1.5 font-mono font-semibold rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isTouch ? 'min-h-[44px] py-1.5 text-xs' : isTv ? 'py-1.5 text-xs' : 'py-1 text-[11px]'
                    } ${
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
                  className={`flex items-center gap-1 font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isTouch ? 'min-h-[36px] text-xs' : 'text-[11px]'
                  } ${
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
                title="Mute continuous machinery hum while keeping alarms, clicks, and chimes active"
                aria-label={ambientHumMuted ? 'Unmute ambient machinery hum' : 'Mute ambient machinery hum'}
                className={`flex items-center gap-1 px-2 font-mono font-bold uppercase tracking-wide border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isTouch ? 'min-h-[44px] py-2 text-xs' : isTv ? 'py-2 text-xs' : 'py-1.5 text-[11px]'
                } ${
                  ambientHumMuted
                    ? 'bg-amber-600/30 hover:bg-amber-600/40 border-amber-400 text-amber-100'
                    : 'bg-[#121A24] hover:bg-[#192433] border-slate-700 text-slate-300'
                }`}
              >
                <Waves className={`w-3.5 h-3.5 ${ambientHumMuted ? 'text-amber-300' : 'text-cyan-400'}`} />
                <span>{ambientHumMuted ? 'HUM MUTED' : 'MUTE HUM'}</span>
              </button>

              <button
                type="button"
                onClick={onMasterAck}
                title="Silence all non-SCRAM active alarms and stop flashing (Shortcut: M)"
                className={`flex items-center gap-1 px-2 font-mono font-bold uppercase tracking-wide border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isTouch ? 'min-h-[44px] py-2 text-xs' : isTv ? 'py-2 text-xs' : 'py-1.5 text-[11px]'
                } ${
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
                className={`flex items-center gap-1 px-2 font-mono font-semibold border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isTouch ? 'min-h-[44px] py-2 text-xs' : isTv ? 'py-2 text-xs' : 'py-1.5 text-[11px]'
                } ${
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
                onClick={() => onOpenUtilities(campaignActive ? 'career' : 'faults')}
                title="Open Utilities, Career Upgrades, Fault Matrix, Endings, and Config"
                className={`flex items-center gap-1 px-2 font-mono font-medium border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isTouch ? 'min-h-[44px] py-2 text-xs' : isTv ? 'py-2 text-xs' : 'py-1.5 text-[11px]'
                } ${
                  activeFaultCount > 0
                    ? 'bg-amber-950/50 border-amber-500/70 text-amber-200 hover:bg-amber-900/50'
                    : 'bg-[#121A24] hover:bg-[#192433] text-slate-200 border-slate-700'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  {activeFaultCount > 0 ? `Utilities (${activeFaultCount})` : 'Utilities'}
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
                  className={`px-2 font-mono uppercase tracking-wider rounded-[2px] border transition-colors whitespace-nowrap shrink-0 ${
                    isTouch ? 'min-h-[44px] py-1.5 text-xs' : isTv ? 'py-1.5 text-xs' : 'py-1 text-[10px]'
                  } ${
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
                  className={`flex items-center gap-1 px-2 font-mono font-bold uppercase tracking-wider rounded-[2px] border transition-all whitespace-nowrap shrink-0 ${
                    isTouch ? 'min-h-[44px] py-1.5 text-xs' : isTv ? 'py-1.5 text-xs' : 'py-1 text-[11px]'
                  } ${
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
                  className={`flex items-center gap-1 px-2 font-mono font-bold uppercase tracking-wider rounded-[2px] border transition-all whitespace-nowrap shrink-0 ${
                    isTouch ? 'min-h-[44px] py-1.5 text-xs' : isTv ? 'py-1.5 text-xs' : 'py-1 text-[11px]'
                  } ${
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

          <div className={`grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 min-w-0 ${isTv ? 'gap-2' : 'gap-1.5'}`}>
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
                  className={`border rounded-[2px] flex flex-col justify-between transition-colors min-w-0 ${
                    isTv ? 'px-2.5 py-2' : 'px-2 py-1.5'
                  } ${tileClass}`}
                >
                  <div className="flex items-center justify-between gap-1 min-w-0">
                    <span
                      className={`font-semibold tracking-wide leading-tight truncate ${
                        isTv ? 'text-xs' : 'text-[11px]'
                      }`}
                    >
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
                        isTouch ? 'min-w-[30px] min-h-[30px] flex items-center justify-center' : ''
                      } ${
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
                  <div
                    className={`mt-0.5 flex items-center justify-between font-mono tabular-nums ${
                      isTv ? 'text-xs' : 'text-[10px]'
                    }`}
                  >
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
        </>
      )}

      {coreFailed ? (
        <div
          className={`bg-rose-950/90 border-2 border-rose-400 px-3 py-1.5 rounded-[2px] flex flex-wrap items-center justify-between gap-2 font-mono shadow-[0_0_24px_rgba(244,63,94,0.45)] ${
            isTv ? 'text-sm' : 'text-xs'
          }`}
        >
          <div className="flex items-center gap-2 text-white font-bold tracking-wide">
            <ShieldAlert className="w-4 h-4 text-rose-300 shrink-0" />
            <span>
              REACTOR CORE FAILURE - CONTAINMENT BREACH ({failureReason})
            </span>
          </div>
          <button
            type="button"
            onClick={onResetFromFailure}
            className={`flex items-center gap-1.5 px-3 py-1 bg-white text-rose-950 hover:bg-rose-100 font-bold uppercase tracking-wider rounded-[2px] cursor-pointer ${
              isTouch ? 'min-h-[44px]' : ''
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Dead Reactor</span>
          </button>
        </div>
      ) : endingSequence ? (
        <div
          className={`bg-rose-950/85 border border-rose-400 px-3 py-1 rounded-[2px] flex flex-wrap items-center justify-between gap-2 font-mono ${
            isTv ? 'text-sm' : 'text-xs'
          }`}
        >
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
            className={`flex items-center gap-1 px-2.5 py-0.5 bg-slate-900 hover:bg-slate-800 border border-rose-300 text-rose-100 font-semibold rounded-[2px] cursor-pointer ${
              isTouch ? 'min-h-[44px]' : ''
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Abort Sequence</span>
          </button>
        </div>
      ) : (
        scramActive && (
          <div
            className={`bg-rose-950/65 border border-rose-500/80 px-3 py-1 rounded-[2px] flex flex-wrap items-center justify-between gap-2 font-mono ${
              isTv ? 'text-sm' : 'text-xs'
            }`}
          >
            <div className="flex items-center gap-1.5 text-rose-100 font-semibold">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>TWR-1 SCRAM ACTIVE: {scramReason || 'PROTECTION TRIP'}</span>
            </div>
            <span className="text-rose-200">
              {canResetScram
                ? 'Trip conditions cleared. Click Reset SCRAM to resume rod control.'
                : 'Stabilize power/temp/pressure below trip thresholds to unlock Reset SCRAM.'}
            </span>
          </div>
        )
      )}
    </header>
  );
};
