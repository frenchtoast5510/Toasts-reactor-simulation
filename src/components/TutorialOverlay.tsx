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

export type TutorialStepNumber = 1 | 2 | 3 | 4 | 5 | 6;

interface TutorialOverlayProps {
  open: boolean;
  step: TutorialStepNumber;
  state: ReactorState;
  controls: ControlInputs;
  interlocks: SafetyInterlocks;
  onStepChange: (step: TutorialStepNumber) => void;
  onExit: () => void;
  onStartColdTutorial: () => void;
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
    title: 'Step 1 – Start Cooling & Condenser Pumps',
    targetLabel: 'Pump >= 75% & Condenser Running',
    body: 'Raise the Primary Coolant Pump speed to 75–100% and switch the Condenser Pump to Running so coolant circulates through the core and steam generator.',
    checkDone: (s, c) => s.pumpSpeed >= 75 && c.condenserPump,
  },
  {
    num: 2,
    title: 'Step 2 – Energize Pressurizer Heaters',
    targetLabel: 'Heaters AUTO/BOOST · Pressure >= 30 bar',
    body: 'Switch Pressurizer Heaters from OFF to AUTO (or BOOST) to pressurize the primary loop above 30 bar so coolant stays liquid as the core warms up.',
    checkDone: (s, c) => c.heaterMode !== 'off' && s.primaryPressure >= 30,
  },
  {
    num: 3,
    title: 'Step 3 – Withdraw Rods to Criticality & Heatup',
    targetLabel: 'Power 85-105% & Core Temp >= 295°C',
    body: 'Withdraw Control Rods (use -2% / -0.5% or [ key) past ~74% to reach positive reactivity (+pcm), warm the core past 295°C, then trim rods near 32–38% to hold 85–105% power.',
    checkDone: (s) =>
      s.thermalPower >= 85 &&
      s.thermalPower <= 106 &&
      s.coreOutletTemp >= 295,
  },
  {
    num: 4,
    title: 'Step 4 – Stabilize Temp & Primary Pressure',
    targetLabel: 'Temp 295-332°C & Pressure 145-162 bar',
    body: 'Monitor Core Outlet Temp (295–332°C) and Primary Pressure (145–162 bar) in their green gauge zones. Use Pressurizer Heaters or Spray if pressure drifts.',
    checkDone: (s) =>
      s.coreOutletTemp >= 295 &&
      s.coreOutletTemp <= 332 &&
      s.primaryPressure >= 145 &&
      s.primaryPressure <= 162,
  },
  {
    num: 5,
    title: 'Step 5 – Spin Up Turbine & Sync Grid',
    targetLabel: 'Electrical Output Synchronized to Demand',
    body: 'Open the Turbine Governor valve (or click Auto-Match Grid) to spin the turbine to ~1800 RPM until Electrical Output matches Grid Demand and the Synchronized indicator turns green.',
    checkDone: (s, c) =>
      c.gridDemand >= 200 &&
      s.turbineRpm >= 1400 &&
      Math.abs(s.electricalOutput - c.gridDemand) <= 25,
  },
  {
    num: 6,
    title: 'Step 6 – Safety Interlocks, Master ACK & SCRAM',
    targetLabel: 'All Safeties Armed · Review SCRAM Controls',
    body: 'Keep Auto Safeties ARMED unless testing failure modes. Use Master ACK (M) to silence non-SCRAM alarms, Lift Guard + SCRAM for emergency trips, and Reset SCRAM once conditions return safe.',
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
  onStartColdTutorial,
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
    if (!open || !autoAdvance || step >= 6) return;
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
      className="fixed bottom-4 right-4 z-40 w-[395px] max-w-[calc(100vw-2rem)] bg-[#0C131D]/95 border-2 border-cyan-400 rounded-[2px] shadow-[0_14px_40px_rgba(0,0,0,0.85)] p-4 backdrop-blur-sm"
    >
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-300">
            <GraduationCap className="w-4 h-4" />
            <span>TWR-1 Cold Startup Training · {step} of 6</span>
          </div>
          <h3 className="text-sm font-bold text-slate-100 mt-0.5">
            {currentDef.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onExit}
          aria-label="Close tutorial overlay"
          className="p-1 text-slate-300 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-1 my-2.5">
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
                ? 'bg-emerald-500'
                : 'bg-slate-800 hover:bg-slate-700'
            }`}
          />
        ))}
      </div>

      <p className="text-xs text-slate-200 leading-relaxed">{currentDef.body}</p>

      <div
        className={`mt-2.5 px-2.5 py-2 border rounded-[2px] flex items-center justify-between gap-2 text-[11px] font-mono ${
          isStepDone
            ? 'bg-emerald-950/45 border-emerald-500/80 text-emerald-200'
            : 'bg-[#070A0F] border-slate-700 text-slate-300'
        }`}
      >
        <span className="truncate">{currentDef.targetLabel}</span>
        <span className="flex items-center gap-1 font-semibold shrink-0">
          {isStepDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          {advancing ? 'ADVANCING...' : isStepDone ? 'TARGET MET' : 'IN PROGRESS'}
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] font-mono">
        <button
          type="button"
          onClick={() => {
            wasIncompleteOnStepRef.current = true;
            onStartColdTutorial();
          }}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-[#121C29] hover:bg-[#19283A] border border-slate-600 rounded-[2px] text-cyan-200 cursor-pointer"
          title="Reset TWR-1 to Cold Shutdown (0% power) and restart Step 1"
        >
          <PlayCircle className="w-3.5 h-3.5" />
          <span>Restart Cold Startup</span>
        </button>

        <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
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
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono bg-[#121A24] hover:bg-[#1B2636] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-600 rounded-[2px] text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (step < 6) {
                onStepChange((step + 1) as TutorialStepNumber);
              } else {
                onExit();
              }
            }}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-semibold bg-cyan-600 hover:bg-cyan-500 border border-cyan-400 rounded-[2px] text-white cursor-pointer"
          >
            <span>{step < 6 ? 'Next' : 'Finish'}</span>
            {step < 6 && <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="px-2.5 py-1.5 text-xs font-mono text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-[2px] cursor-pointer"
        >
          Exit Tutorial
        </button>
      </div>
    </div>
  );
};
