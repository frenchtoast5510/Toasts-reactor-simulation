import React from 'react';
import { Activity, Gauge, ShieldAlert, Sliders } from 'lucide-react';

export type MobileTab = 'controls' | 'gauges' | 'schematic' | 'safety';

interface MobileBottomNavProps {
  activeTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  alertCount: number;
  hasCriticalAlert: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  alertCount,
  hasCriticalAlert,
}) => {
  const tabs: {
    id: MobileTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'controls',
      label: 'Controls',
      icon: <Sliders className="w-4 h-4" />,
    },
    {
      id: 'gauges',
      label: 'Core & Gauges',
      icon: <Gauge className="w-4 h-4" />,
    },
    {
      id: 'schematic',
      label: 'Schematic & Trend',
      icon: <Activity className="w-4 h-4" />,
    },
    {
      id: 'safety',
      label: 'Safeties & Faults',
      icon: <ShieldAlert className="w-4 h-4" />,
      badge: alertCount,
    },
  ];

  return (
    <nav
      aria-label="Mobile console navigation"
      className="shrink-0 bg-[#0B1017] border-t border-slate-700 grid grid-cols-4 gap-1 p-1.5 z-30"
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            className={`min-h-[50px] px-1 py-1.5 rounded-[2px] border flex flex-col items-center justify-center gap-1 relative transition-colors cursor-pointer ${
              active
                ? 'bg-cyan-950/60 border-cyan-400 text-cyan-200'
                : 'bg-[#080C12] border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {tab.icon}
            <span className="text-[10px] font-mono font-semibold leading-none text-center truncate w-full">
              {tab.label}
            </span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span
                className={`absolute top-1 right-1.5 px-1 min-w-[16px] h-4 flex items-center justify-center text-[9px] font-mono font-bold rounded-full ${
                  hasCriticalAlert
                    ? 'bg-rose-600 text-white'
                    : 'bg-amber-500 text-slate-950'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
