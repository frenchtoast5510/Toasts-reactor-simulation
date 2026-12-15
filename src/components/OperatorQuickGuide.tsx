import React from 'react';
import { CheckCircle2, Circle, Compass, X } from 'lucide-react';
import {
  ControlInputs,
  DerivedReactorLimits,
  ReactorState,
} from '../simulation/pwrPhysics';

interface OperatorQuickGuideProps {
  state: ReactorState;
  controls: ControlInputs;
  derivedLimits: DerivedReactorLimits;
  onClose?: () => void;
  compact?: boolean;
}

export const OperatorQuickGuide: React.FC<OperatorQuickGuideProps> = ({
  state,
  controls,
  derivedLimits,
  onClose,
  compact = false,
}) => {
  const step1Done = state.pumpSpeed >= 50 && controls.condenserPump;
  const step2Done =
    state.thermalPower >= 15 && state.thermalPower <= derivedLimits.powerWarn;
  const step3Done =
    state.coreOutletTemp >= derivedLimits.tempSafeMin - 10 &&
    state.coreOutletTemp <= derivedLimits.tempWarn &&
    state.primaryPressure >= derivedLimits.pressureSafeMin - 5 &&
    state.primaryPressure <= derivedLimits.pressureWarn;
  const step4Done =
    step3Done && Math.abs(state.electricalOutput - controls.gridDemand) <= 35;

  const steps = [
    {
      title: '1. Verify Cooling Flow',
      action: 'Keep Primary Pump >= 50% & Condenser Running',
      done: step1Done,
    },
    {
      title: '2. Set Reactor Power',
      action: 'Trim Control Rods (-% raises power, +% lowers)',
      done: step2Done,
    },
    {
      title: '3. Hold Safe Temp & Pressure',
      action: `Keep Temp ${derivedLimits.tempSafeMin}-${derivedLimits.tempSafeMax}°C & Pressure ${derivedLimits.pressureSafeMin}-${derivedLimits.pressureSafeMax} bar`,
      done: step3Done,
    },
    {
      title: '4. Match Grid Demand',
      action: 'Adjust Turbine Governor or enable Reactor Auto Mode',
      done: step4Done,
    },
  ];

  const activeIdx = steps.findIndex((s) => !s.done);

  return (
    <div
      className={`bg-[#0B121B] border border-cyan-800/70 rounded-[2px] ${
        compact ? 'px-3 py-1.5' : 'p-3'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-cyan-300">
          <Compass className="w-3.5 h-3.5" />
          <span>TWR-1 Operator Quick-Guide</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close operator quick-guide"
            className="p-0.5 text-slate-400 hover:text-slate-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div
        className={`grid gap-1.5 ${
          compact ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-1'
        }`}
      >
        {steps.map((step, idx) => {
          const isNext = idx === activeIdx;
          return (
            <div
              key={step.title}
              className={`px-2 py-1.5 border rounded-[2px] flex items-start gap-1.5 ${
                step.done
                  ? 'bg-emerald-950/25 border-emerald-800/60 text-emerald-200'
                  : isNext
                  ? 'bg-cyan-950/40 border-cyan-500/80 text-cyan-100'
                  : 'bg-[#080C12] border-slate-800 text-slate-400'
              }`}
            >
              {step.done ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Circle
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                    isNext ? 'text-cyan-400' : 'text-slate-600'
                  }`}
                />
              )}
              <div className="min-w-0">
                <div className="text-[10px] font-semibold leading-tight truncate">
                  {step.title}
                </div>
                <div className="text-[9px] font-mono text-slate-300 leading-tight mt-0.5">
                  {step.action}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
