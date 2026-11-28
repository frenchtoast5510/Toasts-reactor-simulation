import React from 'react';
import { Flame, AlertOctagon, RotateCcw, Activity, Eye } from 'lucide-react';
import { ReactorState, formatSimClock } from '../simulation/pwrPhysics';

interface ReactorEndingOverlayProps {
  open: boolean;
  state: ReactorState;
  onRestartDead: () => void;
  onRestartNominal: () => void;
  onDismissToConsole: () => void;
}

export const ReactorEndingOverlay: React.FC<ReactorEndingOverlayProps> = ({
  open,
  state,
  onRestartDead,
  onRestartNominal,
  onDismissToConsole,
}) => {
  if (!open || !state.coreFailed) return null;

  const isBlowout = state.failureKind === 'blowout';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isBlowout ? 'TWR-1 Containment Blowout Ending' : 'TWR-1 Core Meltdown Ending'}
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 backdrop-blur-[2px] p-2.5 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto overscroll-contain bg-[#090C11] border-2 border-rose-500 rounded-[2px] shadow-[0_0_70px_rgba(225,29,72,0.5)]">
        <div className="px-4 sm:px-6 py-4 bg-rose-950/75 border-b border-rose-700/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {isBlowout ? (
              <AlertOctagon className="w-7 h-7 text-rose-300 shrink-0" />
            ) : (
              <Flame className="w-7 h-7 text-amber-300 shrink-0" />
            )}
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-rose-200">
                UNIT: TWR-1 · POST-ACCIDENT TERMINATION
              </div>
              <h2 className="text-lg sm:text-xl font-bold tracking-wide text-white">
                {isBlowout
                  ? 'PRIMARY VESSEL & CONTAINMENT BLOWOUT'
                  : 'REACTOR CORE THERMAL MELTDOWN'}
              </h2>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-rose-200 tabular-nums shrink-0">
            T+{formatSimClock(state.failureTime ?? state.simTime)}
          </span>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          <p className="text-sm text-slate-200 leading-relaxed">
            {isBlowout
              ? 'Extreme primary loop pressurization ruptured the reactor pressure vessel and breached primary containment. Superheated steam shockwaves vented across the turbine hall, severing off-site grid power.'
              : 'Sustained heat removal loss drove fuel cladding past structural melt limits. Primary instrumentation bus power is offline and emergency battery lighting remains active over residual decay fire.'}
          </p>

          <div className="bg-[#05070A] border border-rose-900/70 rounded-[2px] p-3 text-xs font-mono text-rose-200">
            CAUSE: {state.failureReason || 'CATASTROPHIC CORE FAILURE'}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
            <div className="bg-[#070A0F] border border-slate-800 p-2.5 rounded-[2px]">
              <div className="text-[10px] uppercase text-slate-400">Peak Core Temp</div>
              <div className="text-base font-bold text-rose-400">
                {state.coreOutletTemp.toFixed(1)}°C
              </div>
            </div>
            <div className="bg-[#070A0F] border border-slate-800 p-2.5 rounded-[2px]">
              <div className="text-[10px] uppercase text-slate-400">Primary Press</div>
              <div className="text-base font-bold text-amber-300">
                {state.primaryPressure.toFixed(1)} bar
              </div>
            </div>
            <div className="bg-[#070A0F] border border-slate-800 p-2.5 rounded-[2px]">
              <div className="text-[10px] uppercase text-slate-400">Decay Heat</div>
              <div className="text-base font-bold text-orange-300">
                {state.decayHeat.toFixed(1)}%
              </div>
            </div>
            <div className="bg-[#070A0F] border border-slate-800 p-2.5 rounded-[2px]">
              <div className="text-[10px] uppercase text-slate-400">Grid Output</div>
              <div className="text-base font-bold text-slate-300">0 MWe</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRestartDead}
                className="min-h-[44px] flex items-center gap-1.5 px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider bg-rose-600 hover:bg-rose-500 text-white border border-rose-300 rounded-[2px] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Dead Reactor</span>
              </button>
              <button
                type="button"
                onClick={onRestartNominal}
                className="min-h-[44px] flex items-center gap-1.5 px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider bg-[#121A24] hover:bg-[#1B2636] text-emerald-200 border border-emerald-600/80 rounded-[2px] cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>RESET TO NOMINAL (100%)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onDismissToConsole}
              className="min-h-[44px] flex items-center gap-1.5 px-3 py-2 text-xs font-mono text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-[2px] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Inspect Wreckage Console</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
