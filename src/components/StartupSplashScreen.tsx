import React from 'react';
import {
  Activity,
  PowerOff,
  GraduationCap,
  X,
  Gamepad2,
  Lock,
  Sparkles,
} from 'lucide-react';

export type LaunchMode = 'nominal' | 'cold' | 'tutorial';

interface StartupSplashScreenProps {
  open: boolean;
  canDismiss: boolean;
  onSelectMode: (mode: LaunchMode) => void;
  onDismiss: () => void;
}

export const StartupSplashScreen: React.FC<StartupSplashScreenProps> = ({
  open,
  canDismiss,
  onSelectMode,
  onDismiss,
}) => {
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
        'Start TWR-1 in a completely dead state with ambient cold coolant, pumps offline, and rods inserted for freeform manual startup.',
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-[#04060A]/92 backdrop-blur-sm p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Toasts Web Reactor Mode Selector"
    >
      <div className="w-full max-w-5xl max-h-[92dvh] overflow-y-auto overscroll-contain bg-[#0B1017] border border-slate-700 rounded-[2px] shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex items-start justify-between gap-4 bg-[#080C12]">
          <div>
            <div className="nameplate-engraved inline-flex items-center gap-2 border border-slate-600/80 px-3 py-1 rounded-[2px] mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" aria-hidden="true" />
              <span className="text-[10px] sm:text-[11px] font-mono font-semibold tracking-widest uppercase text-slate-200">
                UNIT: TWR-1 PRESSURIZED WATER REACTOR SIMULATION
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-wide text-slate-100">
              Toasts Web Reactor
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Select a top-level simulation mode and operating scenario for Unit TWR-1.
            </p>
          </div>

          {canDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Return to active simulation"
              className="min-h-[44px] min-w-[44px] p-2 bg-[#121A24] hover:bg-[#1B2636] border border-slate-700 rounded-[2px] text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-300">
              1. Top-Level Mode Selection
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-[#09131C] border-2 border-cyan-400/90 rounded-[2px] shadow-[0_0_24px_rgba(34,211,238,0.16)] flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Gamepad2 className="w-5 h-5 text-cyan-300 shrink-0" />
                    <h2 className="text-base font-bold tracking-wide text-white">
                      ARCADE MODE
                    </h2>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 bg-emerald-950/70 border border-emerald-400/80 text-emerald-200 rounded-[2px]">
                      ACTIVE
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Freeplay operations, dead-plant startup scenarios, fault injection drills, Reactor Auto-Pilot testing, and guided operator training on Unit TWR-1.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled
                aria-disabled="true"
                className="text-left p-4 bg-[#080B10] border border-slate-800 rounded-[2px] opacity-60 cursor-not-allowed flex items-start justify-between gap-4 select-none"
              >
                <div className="space-y-1.5 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                      <h2 className="text-base font-bold tracking-wide text-slate-300">
                        CAMPAIGN MODE
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 bg-amber-950/60 border border-amber-600/70 text-amber-200 rounded-[2px] shrink-0">
                      <Sparkles className="w-3 h-3" />
                      COMING SOON
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Progressive multi-shift reactor operator missions, seasonal utility grid contracts, refueling outages, and strict regulatory audits.
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-800/90">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-widest text-cyan-300">
              2. Arcade Scenarios - Initialize Unit TWR-1
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {arcadeScenarios.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMode(m.id)}
                  className={`min-h-[44px] text-left p-4 bg-[#080C12] border rounded-[2px] transition-all flex flex-col justify-between gap-4 cursor-pointer ${m.accentClass}`}
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 bg-[#0E1520] border border-slate-700 rounded-[2px] flex items-center justify-center">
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
        </div>
      </div>
    </div>
  );
};
