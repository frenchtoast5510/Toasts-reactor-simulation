import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  PlayCircle,
  X,
} from 'lucide-react';
import {
  ControlInputs,
  ReactorState,
  SafetyInterlocks,
  areAllSafetiesArmed,
} from '../simulation/pwrPhysics';

export type TutorialStepNumber = 1 | 2 | 3 | 4 | 5;

interface TutorialOverlayProps {
  open: boolean;
  step: TutorialStepNumber;
  state: ReactorState;
  controls: ControlInputs;
  interlocks: SafetyInterlocks;
  onStepChange: (step: TutorialStepNumber) => void;
  onExit: () => void;
  onStartTrainingScenario: () => void;
}

interface StepDefinition {
  num: TutorialStepNumber;
  title: string;
  targetLabel: string;
  body: string;
  checkDone: (
    s: ReactorState,
    c: ControlInputs,
    i: SafetyInterlocks
  ) => boolean;
}

const STEPS: StepDefinition[] = [
  {
    num: 1,
    title: 'Step 1 – Cooling & Circulation',
    targetLabel: 'Pump >= 99% & Condenser Running',
    body: 'Verify the Primary Coolant Pump is running at 100% and the Condenser Pump is active so heat can safely leave the reactor core.',
    checkDone: (s, c) => s.pumpSpeed >= 99 && c.condenserPump,
  },
  {
    num: 2,
    title: 'Step 2 – Raising Reactor Power',
    targetLabel: 'Thermal Power ~95-100% (Green Arc)',
    body: 'Slowly withdraw the Control Rod Bank (decrease insertion % using the -0.5% or -0.1% trim buttons) until Thermal Power reaches the green target zone (~95-100%).',
    checkDone: (s) => s.thermalPower >= 94 && s.thermalPower <= 106,
  },
  {
    num: 3,
    title: 'Step 3 – Pressure & Temperature Balance',
    targetLabel: 'Temp 310-330°C & Pressure 148-162 bar',
    body: 'Watch Core Outlet Temp (~315-325°C) and Primary Pressure (~155 bar). Use Pressurizer Heaters to raise pressure or Spray if pressure climbs too high.',
    checkDone: (s) =>
      s.coreOutletTemp >= 310 &&
      s.coreOutletTemp <= 332 &&
      s.primaryPressure >= 148 &&
      s.primaryPressure <= 162,
  },
  {
    num: 4,
    title: 'Step 4 – Turbine & Grid Synchronization',
    targetLabel: 'Match Grid Demand (Synchronized)',
    body: 'Adjust the Turbine Governor valve to send steam to the turbine until Electrical Output (MWe) matches Grid Demand and the Synchronized indicator turns green.',
    checkDone: (s, c) =>
      c.gridDemand >= 200 && Math.abs(s.electricalOutput - c.gridDemand) <= 25,
  },
  {
    num: 5,
    title: 'Step 5 – Safety Interlocks & SCRAM',
    targetLabel: 'Review Protection & Emergency SCRAM',
    body: 'The Auto Protection Bypass switches can disable automatic SCRAM trips—keep all safeties ARMED unless deliberately testing. Lift the red SCRAM guard anytime for an immediate emergency shutdown.',
    checkDone: (_s, _c, i) => areAllSafetiesArmed(i),
  },
];

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  open,
  step,
  state,
  controls,
  interlocks,
  onStepChange,
  onExit,
  onStartTrainingScenario,
}) => {
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [advancing, setAdvancing] = useState(false);
  const wasIncompleteOnStepRef = useRef<boolean>(false);
  const lastStepRef = useRef<TutorialStepNumber>(step);

  const currentDef = STEPS[step - 1];
  const isStepDone =
    !state.coreFailed && currentDef.checkDone(state, controls, interlocks);

  useEffect(() => {
    if (!open) return;
    if (lastStepRef.current !== step) {
      lastStepRef.current = step;
      wasIncompleteOnStepRef.current = !isStepDone;
      setAdvancing(false);
    } else if (!isStepDone) {
      wasIncompleteOnStepRef.current = true;
    }
  }, [open, step, isStepDone]);

  useEffect(() => {
    if (!open || !autoAdvance || step >= 5) return;
    if (isStepDone && wasIncompleteOnStepRef.current) {
      setAdvancing(true);
      const timer = setTimeout(() => {
        setAdvancing(false);
        onStepChange((step + 1) as TutorialStepNumber);
      }, 1100);
      return () => clearTimeout(timer);
    }
  }, [open, autoAdvance, step, isStepDone, onStepChange]);

  if (!open) return null;

  return (
    <div
      role="region"
      aria-label="TWR-1 Interactive Operator Tutorial"
      className="fixed bottom-4 right-4 z-40 w-[370px] max-w-[calc(100vw-2rem)] bg-[#0C131D]/95 border-2 border-cyan-500/80 rounded-[2px] shadow-[0_12px_36px_rgba(0,0,0,0.8)] p-3.5 backdrop-blur-sm"
    >
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-cyan-300">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>TWR-1 Guided Training · {step} of 5</span>
          </div>
          <h3 className="text-xs font-bold text-slate-100 mt-0.5">
            {currentDef.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onExit}
          aria-label="Close tutorial overlay"
          className="p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-1 my-2">
        {STEPS.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => onStepChange(s.num)}
            aria-label={`Jump to tutorial step ${s.num}`}
            className={`h-1.5 flex-1 rounded-[1px] transition-colors cursor-pointer ${
              s.num === step
                ? 'bg-cyan-400'
                : s.num < step
                ? 'bg-emerald-500/80'
                : 'bg-slate-800 hover:bg-slate-700'
            }`}
          />
        ))}
      </div>

      <p className="text-xs text-slate-200 leading-relaxed">{currentDef.body}</p>

      <div
        className={`mt-2.5 px-2.5 py-1.5 border rounded-[2px] flex items-center justify-between gap-2 text-[10px] font-mono ${
          isStepDone
            ? 'bg-emerald-950/40 border-emerald-600/70 text-emerald-300'
            : 'bg-[#070A0F] border-slate-800 text-slate-400'
        }`}
      >
        <span className="truncate">{currentDef.targetLabel}</span>
        <span className="flex items-center gap-1 font-semibold shrink-0">
          {isStepDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          {advancing ? 'ADVANCING...' : isStepDone ? 'TARGET MET' : 'IN PROGRESS'}
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[10px] font-mono">
        <button
          type="button"
          onClick={() => {
            wasIncompleteOnStepRef.current = true;
            onStartTrainingScenario();
          }}
          className="flex items-center gap-1 px-2 py-1 bg-[#121C29] hover:bg-[#19283A] border border-slate-700 rounded-[2px] text-cyan-200 cursor-pointer"
          title="Sets TWR-1 to 25% hot power with 80% pump so you can practice ramping up step-by-step"
        >
          <PlayCircle className="w-3 h-3" />
          <span>Load Training Ramp</span>
        </button>

        <label className="flex items-center gap-1.5 text-slate-400 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoAdvance}
            onChange={(e) => setAutoAdvance(e.target.checked)}
            className="accent-cyan-400 cursor-pointer"
          />
          <span>Auto-Advance</span>
        </label>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => onStepChange((step - 1) as TutorialStepNumber)}
            className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono bg-[#121A24] hover:bg-[#1B2636] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 rounded-[2px] text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (step < 5) {
                onStepChange((step + 1) as TutorialStepNumber);
              } else {
                onExit();
              }
            }}
            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-mono font-semibold bg-cyan-600 hover:bg-cyan-500 border border-cyan-400 rounded-[2px] text-white cursor-pointer"
          >
            <span>{step < 5 ? 'Next' : 'Finish'}</span>
            {step < 5 && <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="px-2.5 py-1.5 text-[11px] font-mono text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-[2px] cursor-pointer"
        >
          Exit Tutorial
        </button>
      </div>
    </div>
  );
};
