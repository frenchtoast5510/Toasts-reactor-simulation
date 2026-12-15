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
  DerivedReactorLimits,
  ReactorState,
  SafetyInterlocks,
  areAllSafetiesArmed,
} from '../simulation/pwrPhysics';
import { DeviceLayout } from '../utils/deviceLayout';

export type TutorialStepNumber = 1 | 2 | 3 | 4 | 5 | 6;

interface TutorialOverlayProps {
  open: boolean;
  step: TutorialStepNumber;
  state: ReactorState;
  controls: ControlInputs;
  interlocks: SafetyInterlocks;
  derivedLimits: DerivedReactorLimits;
  onStepChange: (step: TutorialStepNumber) => void;
  onStepCompleteChime: () => void;
  onExit: () => void;
  onStartColdTutorial: () => void;
  deviceLayout?: DeviceLayout;
}

interface StepDefinition {
  num: TutorialStepNumber;
  title: string;
  targetLabel: string;
  body: string;
  checkDone: (
    s: ReactorState,
    c: ControlInputs,
    i: SafetyInterlocks,
    d: DerivedReactorLimits
  ) => boolean;
}

const STEPS: StepDefinition[] = [
  {
    num: 1,
    title: 'Step 1 – Start Cooling Flow',
    targetLabel: 'Pump >= 75% & Condenser Running',
    body: 'On the left panel under Primary Coolant Pump, drag the slider to 75% or higher. Then click the Condenser Pump button so it turns green and reads "Running".',
    checkDone: (s, c) => s.pumpSpeed >= 75 && c.condenserPump,
  },
  {
    num: 2,
    title: 'Step 2 – Pressurize the Loop',
    targetLabel: 'Heaters AUTO/BOOST · Pressure >= 30 bar',
    body: 'Under Pressurizer, click "AUTO" under Heaters. Watch the Primary Pressure gauge climb past 30 bar so the water stays liquid as it heats up.',
    checkDone: (s, c) => c.heaterMode !== 'off' && s.primaryPressure >= 30,
  },
  {
    num: 3,
    title: 'Step 3 – Start the Reactor Core',
    targetLabel: 'Thermal Power >= 50%',
    body: 'Under Control Rod Bank, click "-2%" (or press [) to slowly pull rods out until the Thermal Power gauge climbs above 50%.',
    checkDone: (s) => s.thermalPower >= 50,
  },
  {
    num: 4,
    title: 'Step 4 – Reach the Green Zone',
    targetLabel: 'Power & Temp inside Green Arc',
    body: 'Use "-0.5%" or "+0.5%" under Control Rod Bank to hold Thermal Power inside the green arc on the gauge while Core Outlet Temp warms into its green zone.',
    checkDone: (s, _c, _i, d) =>
      s.thermalPower >= d.powerSafeMin &&
      s.thermalPower <= d.powerSafeMax &&
      s.coreOutletTemp >= d.tempSafeMin &&
      s.coreOutletTemp <= d.tempSafeMax,
  },
  {
    num: 5,
    title: 'Step 5 – Spin Turbine & Match Grid',
    targetLabel: 'Electrical Output Matched to Demand',
    body: 'Under Turbine Governor, click the "Auto-Match" button (or drag the Turbine Valve slider) until Electrical Output matches Grid Demand.',
    checkDone: (s, c) =>
      c.gridDemand >= 200 &&
      s.turbineRpm >= 1400 &&
      Math.abs(s.electricalOutput - c.gridDemand) <= 40,
  },
  {
    num: 6,
    title: 'Step 6 - Safeguards & Emergency Controls',
    targetLabel: 'All Auto Safeguards ARMED',
    body: 'Check the right panel: TWR-1 Safeguards & Interlocks should read "ARMED". Remember: "Pressure Relief" lowers pressure, "Master ACK" silences alarms, and "Guard + SCRAM" trips the unit in an emergency.',
    checkDone: (_s, _c, i) => areAllSafetiesArmed(i),
  },
];

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  open,
  step,
  state,
  controls,
  interlocks,
  derivedLimits,
  onStepChange,
  onStepCompleteChime,
  onExit,
  onStartColdTutorial,
  deviceLayout = 'pc',
}) => {
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [holdMs, setHoldMs] = useState(0);
  const [stepCompleteFlash, setStepCompleteFlash] = useState(false);

  const isMobile = deviceLayout === 'mobile';
  const isTouch = deviceLayout === 'mobile' || deviceLayout === 'tablet';
  const isTv = deviceLayout === 'tv';

  const currentDef = STEPS[step - 1];
  const isStepDone =
    !state.coreFailed &&
    currentDef.checkDone(state, controls, interlocks, derivedLimits);

  const isDoneRef = useRef(isStepDone);
  const stepRef = useRef(step);
  const autoAdvanceRef = useRef(autoAdvance);
  const advancingRef = useRef(false);
  const onStepChangeRef = useRef(onStepChange);
  const onChimeRef = useRef(onStepCompleteChime);

  isDoneRef.current = isStepDone;
  stepRef.current = step;
  autoAdvanceRef.current = autoAdvance;
  onStepChangeRef.current = onStepChange;
  onChimeRef.current = onStepCompleteChime;

  useEffect(() => {
    setHoldMs(0);
    setStepCompleteFlash(false);
    advancingRef.current = false;
  }, [step, open]);

  useEffect(() => {
    if (!open) return;

    let lastTick = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      const elapsed = now - lastTick;
      lastTick = now;

      if (
        !autoAdvanceRef.current ||
        stepRef.current >= 6 ||
        advancingRef.current
      ) {
        return;
      }

      if (isDoneRef.current) {
        setHoldMs((prev) => {
          const next = Math.min(1000, prev + elapsed);
          if (next >= 1000 && !advancingRef.current) {
            advancingRef.current = true;
            setStepCompleteFlash(true);
            onChimeRef.current();
            const nextStep = (stepRef.current + 1) as TutorialStepNumber;
            setTimeout(() => {
              onStepChangeRef.current(nextStep);
            }, 520);
          }
          return next;
        });
      } else {
        setHoldMs((prev) => (prev !== 0 ? 0 : prev));
      }
    }, 80);

    return () => clearInterval(interval);
  }, [open]);

  if (!open) return null;

  const holdPct = Math.min(100, Math.round((holdMs / 1000) * 100));

  return (
    <div
      role="region"
      aria-label="TWR-1 Interactive Operator Tutorial"
      className={`fixed z-40 bg-[#0C131D]/95 border-2 rounded-[2px] shadow-[0_14px_40px_rgba(0,0,0,0.85)] backdrop-blur-sm transition-colors ${
        isMobile
          ? 'bottom-[74px] left-2 right-2 w-auto max-h-[54dvh] overflow-y-auto p-3'
          : isTv
          ? 'bottom-5 right-5 w-[470px] max-w-[calc(100vw-2rem)] p-5'
          : 'bottom-4 right-4 w-[405px] max-w-[calc(100vw-2rem)] p-4'
      } ${
        stepCompleteFlash
          ? 'border-emerald-400 shadow-[0_0_28px_rgba(16,185,129,0.5)]'
          : 'border-cyan-400'
      }`}
    >
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-300">
            <GraduationCap className="w-4 h-4" />
            <span>TWR-1 Guided Startup · Step {step} of 6</span>
          </div>
          <h3 className={`font-bold text-slate-100 mt-0.5 ${isTv ? 'text-base' : 'text-sm'}`}>
            {currentDef.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onExit}
          aria-label="Close tutorial overlay"
          className={`p-1 text-slate-300 hover:text-white cursor-pointer ${
            isTouch ? 'min-h-[44px] min-w-[44px] flex items-center justify-center' : ''
          }`}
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
        className={`mt-2.5 px-2.5 py-2 border rounded-[2px] space-y-1.5 text-[11px] font-mono transition-colors ${
          stepCompleteFlash
            ? 'bg-emerald-600/35 border-emerald-400 text-white'
            : isStepDone
            ? 'bg-emerald-950/45 border-emerald-500/80 text-emerald-200'
            : 'bg-[#070A0F] border-slate-700 text-slate-300'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">{currentDef.targetLabel}</span>
          <span className="flex items-center gap-1 font-bold shrink-0">
            {(isStepDone || stepCompleteFlash) && (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
            {stepCompleteFlash
              ? 'STEP COMPLETE!'
              : isStepDone
              ? step < 6 && autoAdvance
                ? `HOLDING ${(holdMs / 1000).toFixed(1)}s`
                : 'TARGET MET'
              : 'WAITING'}
          </span>
        </div>

        {step < 6 && autoAdvance && (isStepDone || stepCompleteFlash) && (
          <div className="h-1 w-full bg-slate-900 rounded-[1px] overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-75"
              style={{ width: `${stepCompleteFlash ? 100 : holdPct}%` }}
            />
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] font-mono">
        <button
          type="button"
          onClick={() => {
            setHoldMs(0);
            setStepCompleteFlash(false);
            advancingRef.current = false;
            onStartColdTutorial();
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1 bg-[#121C29] hover:bg-[#19283A] border border-slate-600 rounded-[2px] text-cyan-200 cursor-pointer ${
            isTouch ? 'min-h-[44px]' : ''
          }`}
          title="Reset TWR-1 to Dead Reactor (0% power) and restart Step 1"
        >
          <PlayCircle className="w-3.5 h-3.5" />
          <span>Restart Dead Reactor</span>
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
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono bg-[#121A24] hover:bg-[#1B2636] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-600 rounded-[2px] text-slate-200 cursor-pointer ${
              isTouch ? 'min-h-[44px]' : ''
            }`}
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
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-semibold bg-cyan-600 hover:bg-cyan-500 border border-cyan-400 rounded-[2px] text-white cursor-pointer ${
              isTouch ? 'min-h-[44px]' : ''
            }`}
          >
            <span>{step < 6 ? 'Next' : 'Finish'}</span>
            {step < 6 && <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>

        <button
          type="button"
          onClick={onExit}
          className={`px-2.5 py-1.5 text-xs font-mono text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-[2px] cursor-pointer ${
            isTouch ? 'min-h-[44px]' : ''
          }`}
        >
          Exit Tutorial
        </button>
      </div>
    </div>
  );
};
