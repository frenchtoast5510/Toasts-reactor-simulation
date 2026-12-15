import React, { useEffect, useState } from 'react';
import {
  Activity,
  PowerOff,
  GraduationCap,
  X,
  Gamepad2,
  Briefcase,
  CheckCircle2,
  Coins,
  ArrowUpRight,
  KeyRound,
  Award,
} from 'lucide-react';
import {
  CAMPAIGN_SHIFTS,
  CampaignSaveData,
  CampaignShiftId,
} from '../simulation/campaign';
import { formatMoeToleranceLabel, formatSimClock } from '../simulation/pwrPhysics';

export type LaunchMode = 'nominal' | 'cold' | 'tutorial';

interface StartupSplashScreenProps {
  open: boolean;
  canDismiss: boolean;
  initialModeTab?: 'arcade' | 'campaign';
  campaignSave: CampaignSaveData;
  activeShiftId: CampaignShiftId | null;
  onSelectMode: (mode: LaunchMode) => void;
  onSelectCampaignShift: (shiftId: CampaignShiftId) => void;
  onRedeemPasskey: (input: string) => boolean;
  onOpenCareerUpgrades: () => void;
  onDismiss: () => void;
}

export const StartupSplashScreen: React.FC<StartupSplashScreenProps> = ({
  open,
  canDismiss,
  initialModeTab = 'arcade',
  campaignSave,
  activeShiftId,
  onSelectMode,
  onSelectCampaignShift,
  onRedeemPasskey,
  onOpenCareerUpgrades,
  onDismiss,
}) => {
  const [selectedTopMode, setSelectedTopMode] = useState<'arcade' | 'campaign'>(
    initialModeTab
  );
  const [passkeyDraft, setPasskeyDraft] = useState('');
  const [passkeyStatus, setPasskeyStatus] = useState<'idle' | 'ok' | 'invalid'>('idle');

  useEffect(() => {
    if (open) {
      setSelectedTopMode(initialModeTab);
      setPasskeyStatus('idle');
    }
  }, [open, initialModeTab]);

  if (!open) return null;

  const arcadeScenarios: {
    id: LaunchMode;
    title: string;
    subtitle: string;
    specs: string;
    icon: React.ReactNode;
    accentClass: string;
  }[] = [
    {
      id: 'nominal',
      title: 'Nominal Operations',
      subtitle:
        'Start TWR-1 stabilized at 100% thermal power and 1000 MWe synced to the grid for monitoring, load swings, or fault drills.',
      specs: '100% Thermal · 325°C Outlet · 155 bar · 1000 MWe Synced',
      icon: <Activity className="w-5 h-5 text-emerald-400" />,
      accentClass:
        'border-emerald-700/70 hover:border-emerald-400 hover:bg-emerald-950/25',
    },
    {
      id: 'cold',
      title: 'Reactor Startup',
      subtitle:
        'Start TWR-1 in a dead state with ambient cold coolant, pumps offline, and rods inserted for freeform manual startup.',
      specs: '0% Flux/Power · 30°C Ambient · 1 bar · Pumps Offline · 0 MWe',
      icon: <PowerOff className="w-5 h-5 text-amber-400" />,
      accentClass:
        'border-amber-700/70 hover:border-amber-400 hover:bg-amber-950/25',
    },
    {
      id: 'tutorial',
      title: 'Tutorial',
      subtitle:
        'Start from a dead reactor and follow the interactive step-by-step operator walkthrough through full grid synchronization.',
      specs: '0% Power · 0 MWe · Interactive 6-Step Guided Walkthrough',
      icon: <GraduationCap className="w-5 h-5 text-cyan-400" />,
      accentClass:
        'border-cyan-600/80 hover:border-cyan-300 hover:bg-cyan-950/30',
    },
  ];

  const completedSet = new Set(campaignSave.completedShifts);
  const completedCount = campaignSave.completedShifts.length;
  const totalUpgradeLevels = Object.values(campaignSave.upgrades).reduce(
    (sum, lvl) => sum + lvl,
    0
  );

  const handlePasskeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onRedeemPasskey(passkeyDraft);
    setPasskeyStatus(ok ? 'ok' : 'invalid');
    if (ok) {
      setPasskeyDraft('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-[#04060A]/92 backdrop-blur-sm p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Toasts Web Reactor Mode Selector"
    >
      <div className="w-full max-w-5xl max-h-[92dvh] overflow-y-auto overscroll-contain bg-[#0B1017] border border-slate-700 rounded-[2px] shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex items-start justify-between gap-4 bg-[#080C12]">
          <div className="min-w-0">
            <div className="nameplate-engraved inline-flex items-center border border-slate-600/80 px-3 py-1 rounded-[2px] mb-2">
              <span className="text-[10px] sm:text-[11px] font-mono font-semibold tracking-widest uppercase text-slate-200">
                UNIT: TWR-1 PRESSURIZED WATER REACTOR SIMULATION
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-wide text-slate-100">
              Toasts Web Reactor
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Select Arcade sandbox operations or launch any of the 10 progressive Campaign dispatch contracts on Unit TWR-1.
            </p>
          </div>

          {canDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Return to active simulation"
              className="min-h-[44px] min-w-[44px] p-2 bg-[#121A24] hover:bg-[#1B2636] border border-slate-700 rounded-[2px] text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-300">
              1. Top-Level Mode Selection
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => setSelectedTopMode('arcade')}
                className={`text-left p-4 rounded-[2px] transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                  selectedTopMode === 'arcade'
                    ? 'bg-[#09131C] border-2 border-cyan-400/90 shadow-[0_0_24px_rgba(34,211,238,0.14)]'
                    : 'bg-[#080C12] border border-slate-700 hover:border-slate-500'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Gamepad2 className="w-5 h-5 text-cyan-300 shrink-0" />
                      <h2 className="text-base font-bold tracking-wide text-white">
                        ARCADE MODE
                      </h2>
                    </div>
                    <span
                      className={`text-[11px] font-mono font-semibold uppercase ${
                        selectedTopMode === 'arcade' ? 'text-cyan-300' : 'text-slate-400'
                      }`}
                    >
                      {selectedTopMode === 'arcade' ? 'Selected' : 'Select'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Freeplay sandbox with Reactor Auto-Pilot, manual Fault Injection Matrix, automated Endings triggers, custom limit sliders, and guided training.
                  </p>
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  3 Scenarios · Auto-Pilot · Fault Spawner · Endings
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTopMode('campaign')}
                className={`text-left p-4 rounded-[2px] transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                  selectedTopMode === 'campaign'
                    ? 'bg-[#091614] border-2 border-emerald-400/90 shadow-[0_0_24px_rgba(16,185,129,0.14)]'
                    : 'bg-[#080C12] border border-slate-700 hover:border-emerald-500/70'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-emerald-400 shrink-0" />
                      <h2 className="text-base font-bold tracking-wide text-white">
                        CAMPAIGN MODE
                      </h2>
                    </div>
                    <span
                      className={`text-[11px] font-mono font-semibold uppercase ${
                        selectedTopMode === 'campaign' ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      {selectedTopMode === 'campaign' ? 'Selected' : 'Select'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Pure manual reactor dispatch across 10 open contracts with organic random faults, credit penalties for trips, and 10 multi-tier hardware upgrades.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-emerald-300">
                  <span>{completedCount}/10 Shifts Cleared</span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>{campaignSave.credits.toLocaleString()} Cr</span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>{totalUpgradeLevels}/40 Upgrades</span>
                </div>
              </button>
            </div>
          </div>

          {selectedTopMode === 'arcade' ? (
            <div className="space-y-2.5 pt-2 border-t border-slate-800/90">
              <div className="text-[11px] font-mono font-semibold uppercase tracking-widest text-cyan-300">
                2. Arcade Scenarios - Initialize Unit TWR-1
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {arcadeScenarios.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMode(m.id)}
                    className={`min-h-[44px] text-left p-4 bg-[#080C12] border rounded-[2px] transition-all flex flex-col justify-between gap-4 cursor-pointer ${m.accentClass}`}
                  >
                    <div className="space-y-2.5">
                      <div className="w-9 h-9 bg-[#0E1520] border border-slate-700 rounded-[2px] flex items-center justify-center">
                        {m.icon}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-100 leading-snug">
                          {m.title}
                        </h3>
                        <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                          {m.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800/90 space-y-1.5">
                      <div className="text-[11px] font-mono text-slate-300 leading-snug">
                        {m.specs}
                      </div>
                      <div className="text-xs font-mono font-semibold uppercase tracking-wider text-cyan-300">
                        Launch Scenario →
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-2 border-t border-slate-800/90">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-mono font-semibold uppercase tracking-widest text-emerald-300">
                  2. Campaign Shifts (All 10 Open) - Manual Operator Contracts
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tabular-nums">
                  <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                    <Coins className="w-3.5 h-3.5" />
                    <span>{campaignSave.credits.toLocaleString()} Cr</span>
                  </span>
                  {canDismiss && (
                    <button
                      type="button"
                      onClick={() => {
                        onDismiss();
                        onOpenCareerUpgrades();
                      }}
                      className="min-h-[36px] px-2.5 py-1 bg-[#121A24] hover:bg-[#192433] border border-slate-600 text-cyan-200 rounded-[2px] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Reactor Upgrades ({totalUpgradeLevels}/40)</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-[#070B11] border border-slate-800 rounded-[2px] p-3 flex flex-wrap items-center justify-between gap-3">
                {campaignSave.passkeyUnlocked ? (
                  <div className="flex items-center gap-2 text-xs font-mono text-amber-200 font-bold">
                    <Award className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      ELI RULES! MASTER OPERATOR UNLOCKED · +15% BONUS CREDITS ON ALL CONTRACT PAYOUTS
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={handlePasskeySubmit}
                    className="w-full flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
                      <KeyRound className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span className="font-semibold uppercase tracking-wider">
                        Campaign Passkey
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                      <input
                        type="text"
                        value={passkeyDraft}
                        onChange={(e) => {
                          setPasskeyDraft(e.target.value);
                          if (passkeyStatus !== 'idle') setPasskeyStatus('idle');
                        }}
                        placeholder="Enter operator passkey..."
                        aria-label="Campaign Passkey"
                        className="min-h-[38px] w-48 sm:w-56 px-2.5 py-1 bg-[#0D131C] border border-slate-600 focus:border-cyan-400 outline-none rounded-[2px] text-xs font-mono text-white placeholder:text-slate-500"
                      />
                      <button
                        type="submit"
                        className="min-h-[38px] px-3 py-1 bg-cyan-600/30 hover:bg-cyan-600/45 border border-cyan-400 text-cyan-100 text-[11px] font-mono font-bold uppercase rounded-[2px] cursor-pointer"
                      >
                        Verify
                      </button>
                    </div>
                    {passkeyStatus === 'invalid' && (
                      <div className="w-full text-[11px] font-mono text-rose-300">
                        Passkey unrecognized. Check exact spelling and capitalization.
                      </div>
                    )}
                  </form>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {CAMPAIGN_SHIFTS.map((shift, idx) => {
                  const isCompleted = completedSet.has(shift.id);
                  const isActive = activeShiftId === shift.id;
                  const isNextRecommended =
                    !isCompleted &&
                    (idx === 0 || completedSet.has(CAMPAIGN_SHIFTS[idx - 1].id));

                  return (
                    <button
                      key={shift.id}
                      type="button"
                      onClick={() => onSelectCampaignShift(shift.id)}
                      className={`min-h-[44px] text-left p-3.5 rounded-[2px] border transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                        isActive
                          ? 'bg-emerald-950/25 border-emerald-400'
                          : isNextRecommended
                          ? 'bg-[#091319] border-cyan-500/80 hover:border-cyan-300'
                          : 'bg-[#080C12] border-slate-700/90 hover:border-emerald-400/80 hover:bg-[#0D141D]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="font-bold text-slate-300">
                            {shift.code} · {shift.difficulty}
                          </span>
                          <span
                            className={`font-bold flex items-center gap-1 ${
                              isCompleted
                                ? 'text-emerald-300'
                                : isNextRecommended
                                ? 'text-cyan-300'
                                : 'text-amber-300'
                            }`}
                          >
                            {isCompleted && <CheckCircle2 className="w-3.5 h-3.5" />}
                            <span>
                              {isCompleted
                                ? 'CLEARED'
                                : isActive
                                ? 'ACTIVE'
                                : isNextRecommended
                                ? 'NEXT'
                                : 'OPEN'}
                            </span>
                          </span>
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-slate-100 leading-snug">
                            {shift.title}
                          </h3>
                          <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                            {shift.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800/90 space-y-1 font-mono tabular-nums">
                        <div className="text-[11px] text-cyan-200 font-semibold">
                          Goal: {shift.objectiveSummary}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-300">
                          <span>
                            {shift.initialGridDemand} MWe ({shift.gridLoadMode.toUpperCase()})
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>MOE {formatMoeToleranceLabel(shift.moePreset)}</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>Window {formatSimClock(shift.shiftDurationSec)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-amber-300 font-bold">
                            +{shift.basePayout} Cr · Penalty -{shift.failurePenalty} Cr
                          </span>
                          <span className="font-semibold uppercase tracking-wider text-emerald-300">
                            {isCompleted ? 'Replay →' : 'Launch →'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

