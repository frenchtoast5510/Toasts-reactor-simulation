import React from 'react';
import { Activity, PowerOff, GraduationCap, X } from 'lucide-react';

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

  const modes: {
    id: LaunchMode;
    title: string;
    subtitle: string;
    specs: string;
    icon: React.ReactNode;
    accentClass: string;
  }[] = [
    {
      id: 'nominal',
      title: 'Nominal Operations (100% Power)',
      subtitle:
        'Start TWR-1 stabilized at full 1000 MWe grid output for immediate monitoring, fine-tuning, or fault testing.',
      specs: '100% Thermal · 325°C Outlet · 155 bar · 1000 MWe Synced',
      icon: <Activity className="w-6 h-6 text-emerald-400" />,
      accentClass:
        'border-emerald-700/60 hover:border-emerald-400 hover:bg-emerald-950/25',
    },
    {
      id: 'cold',
      title: 'Cold Shutdown (Dead Reactor)',
      subtitle:
        'Start TWR-1 completely shut down with cold coolant, pumps off, and rods fully inserted for freeform manual startup.',
      specs: '0% Power · 30°C Coolant · 1 bar · Pumps Off · 0 MWe',
      icon: <PowerOff className="w-6 h-6 text-amber-400" />,
      accentClass:
        'border-amber-700/60 hover:border-amber-400 hover:bg-amber-950/25',
    },
    {
      id: 'tutorial',
      title: 'Guided Cold Startup Tutorial',
      subtitle:
        'Begin in Cold Shutdown and follow the interactive step-by-step walkthrough from dead reactor to full grid synchronization.',
      specs: '0% Power · Interactive 6-Step Guided Walkthrough',
      icon: <GraduationCap className="w-6 h-6 text-cyan-400" />,
      accentClass:
        'border-cyan-600/80 hover:border-cyan-300 hover:bg-cyan-950/30',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04060A]/90 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Toasts Web Reactor Startup Mode Selector"
    >
      <div className="w-full max-w-4xl bg-[#0B1017] border border-slate-700 rounded-[2px] shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-800 flex items-start justify-between gap-4 bg-[#080C12]">
          <div>
            <div className="nameplate-engraved inline-flex items-center gap-2 border border-slate-600/80 px-3 py-1 rounded-[2px] mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" aria-hidden="true" />
              <span className="text-[11px] font-mono font-semibold tracking-widest uppercase text-slate-200">
                UNIT: TWR-1 PRESSURIZED WATER REACTOR SIMULATION
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-wide text-slate-100">
              Toasts Web Reactor
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Select an operating scenario to initialize the TWR-1 primary-secondary control console.
            </p>
          </div>

          {canDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Return to active simulation"
              className="p-2 bg-[#121A24] hover:bg-[#1B2636] border border-slate-700 rounded-[2px] text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMode(m.id)}
              className={`text-left p-5 bg-[#080C12] border rounded-[2px] transition-all flex flex-col justify-between gap-4 cursor-pointer ${m.accentClass}`}
            >
              <div className="space-y-3">
                <div className="w-11 h-11 bg-[#0E1520] border border-slate-700 rounded-[2px] flex items-center justify-center">
                  {m.icon}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-100 leading-snug">
                    {m.title}
                  </h2>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {m.subtitle}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/90 space-y-2">
                <div className="text-[11px] font-mono text-slate-300 leading-snug">
                  {m.specs}
                </div>
                <div className="text-xs font-mono font-semibold uppercase tracking-wider text-cyan-300">
                  Initialize Scenario →
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
