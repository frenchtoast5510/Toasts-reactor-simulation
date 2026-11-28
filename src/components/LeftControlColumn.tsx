import React from 'react';
import {
  Power,
  Flame,
  Droplets,
  Fan,
  Zap,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  ControlInputs,
  FaultState,
  HeaterMode,
  ReactorState,
  SprayMode,
} from '../simulation/pwrPhysics';

interface LeftControlColumnProps {
  state: ReactorState;
  controls: ControlInputs;
  faults: FaultState;
  onChangeRodTarget: (val: number) => void;
  onStepRodTarget: (delta: number) => void;
  onChangePumpTarget: (val: number) => void;
  onStepPumpTarget: (delta: number) => void;
  onTogglePumpTrip: () => void;
  onChangeHeaterMode: (mode: HeaterMode) => void;
  onChangeSprayMode: (mode: SprayMode) => void;
  onStepPressureTrim: (delta: number) => void;
  onChangeTurbineValve: (val: number) => void;
  onStepTurbineValve: (delta: number) => void;
  onToggleCondenserPump: () => void;
  onChangeGridDemand: (mw: number) => void;
  tutorialStep: number | null;
}

export const LeftControlColumn: React.FC<LeftControlColumnProps> = ({
  state,
  controls,
  faults,
  onChangeRodTarget,
  onStepRodTarget,
  onChangePumpTarget,
  onStepPumpTarget,
  onTogglePumpTrip,
  onChangeHeaterMode,
  onChangeSprayMode,
  onStepPressureTrim,
  onChangeTurbineValve,
  onStepTurbineValve,
  onToggleCondenserPump,
  onChangeGridDemand,
  tutorialStep,
}) => {
  const blackout = state.coreFailed;
  const rodControlsDisabled = blackout || state.scramActive || faults.controlRodStuck;
  const pumpControlsDisabled = blackout || faults.pumpTrip;

  const mwDelta = state.electricalOutput - controls.gridDemand;
  const absDelta = Math.abs(mwDelta);
  const syncState =
    absDelta <= 25
      ? 'SYNCHRONIZED'
      : mwDelta < 0
      ? 'UNDER-GEN'
      : 'OVER-GEN';

  return (
    <section
      aria-label="TWR-1 Primary and Secondary Operator Controls"
      className="bg-[#0B1017] border border-slate-800 rounded-[2px] p-2.5 flex flex-col justify-between gap-2 h-full min-h-0"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 shrink-0">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          TWR-1 Operator Controls
        </h2>
        <span className="text-[10px] font-mono tabular-nums text-cyan-400">
          {blackout ? 'UNPOWERED' : `SUBCOOL ${state.subcoolingMargin.toFixed(1)}°C`}
        </span>
      </div>

      <div
        title="Control Rods absorb neutrons. Pull out (-%) to raise reactor power, push in (+%) to lower power."
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all ${
          tutorialStep === 2
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-slate-800'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-200">Control Rod Bank</div>
            <div className="text-[9px] text-slate-400 leading-tight">
              Pull out (-%) to raise power · Push in (+%) to lower
            </div>
          </div>
          <div className="text-right font-mono tabular-nums shrink-0">
            <div className="text-xs font-bold text-slate-100">
              {blackout ? '--.--%' : `${state.rodInsertion.toFixed(2)}%`}
            </div>
            <div
              className={`text-[9px] font-semibold ${
                blackout
                  ? 'text-slate-600'
                  : state.reactivity > 40
                  ? 'text-amber-300'
                  : state.reactivity < -40
                  ? 'text-cyan-300'
                  : 'text-emerald-400'
              }`}
            >
              {blackout
                ? '--- pcm'
                : `${state.reactivity >= 0 ? '+' : ''}${state.reactivity.toFixed(0)} pcm`}
            </div>
          </div>
        </div>

        <input
          type="range"
          aria-label="Control rod bank insertion percentage"
          min={0}
          max={100}
          step={0.1}
          disabled={rodControlsDisabled}
          value={controls.targetRodInsertion}
          onChange={(e) => onChangeRodTarget(Number(e.target.value))}
          className="pwr-slider w-full"
        />

        <div className="grid grid-cols-6 gap-1">
          {([-2, -0.5, -0.1, 0.1, 0.5, 2] as const).map((delta) => (
            <button
              key={delta}
              type="button"
              disabled={rodControlsDisabled}
              onClick={() => onStepRodTarget(delta)}
              className={`py-1 text-[9px] font-mono font-medium bg-[#121A24] hover:bg-[#1A2636] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 rounded-[2px] cursor-pointer ${
                delta < 0 ? 'text-cyan-200' : 'text-amber-200'
              }`}
              title={delta < 0 ? `Withdraw rods ${Math.abs(delta)}%` : `Insert rods ${delta}%`}
            >
              {delta > 0 ? `+${delta}` : delta}%
            </button>
          ))}
        </div>
      </div>

      <div
        title="Primary Coolant Pump circulates water to carry heat out of the reactor core into the Steam Generator."
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all ${
          tutorialStep === 1
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-200">Primary Coolant Pump</div>
            <div className="text-[9px] text-slate-400 leading-tight">
              Carries heat out of core · {blackout ? '--.-' : state.pumpSpeed.toFixed(1)}% flow
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={pumpControlsDisabled}
              onClick={() => onStepPumpTarget(-0.5)}
              className="px-1.5 py-1 text-[9px] font-mono bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-700 rounded-[2px] text-slate-200 cursor-pointer"
            >
              -0.5
            </button>
            <button
              type="button"
              disabled={pumpControlsDisabled}
              onClick={() => onStepPumpTarget(0.5)}
              className="px-1.5 py-1 text-[9px] font-mono bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-700 rounded-[2px] text-slate-200 cursor-pointer"
            >
              +0.5
            </button>
            <button
              type="button"
              disabled={blackout}
              onClick={onTogglePumpTrip}
              className={`flex items-center gap-1 px-2 py-1 text-[9px] font-mono font-semibold border rounded-[2px] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                faults.pumpTrip
                  ? 'bg-emerald-950/50 border-emerald-600/70 text-emerald-300 hover:bg-emerald-900/60'
                  : 'bg-rose-950/40 border-rose-700/70 text-rose-300 hover:bg-rose-900/50'
              }`}
            >
              <Power className="w-2.5 h-2.5" />
              <span>{faults.pumpTrip ? 'Start' : 'Trip'}</span>
            </button>
          </div>
        </div>
        <input
          type="range"
          aria-label="Primary coolant pump speed"
          min={0}
          max={100}
          step={0.5}
          disabled={pumpControlsDisabled}
          value={controls.targetPumpSpeed}
          onChange={(e) => onChangePumpTarget(Number(e.target.value))}
          className="pwr-slider w-full"
        />
      </div>

      <div
        title="Pressurizer keeps water from boiling. Heaters raise primary pressure; Spray lowers primary pressure."
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all ${
          tutorialStep === 3
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-slate-200">Pressurizer</span>
            <span className="text-[9px] text-slate-400 ml-1.5">
              Heaters raise · Spray lowers
            </span>
          </div>
          <div className="flex items-center gap-1 font-mono text-[9px] tabular-nums">
            <button
              type="button"
              disabled={blackout}
              onClick={() => onStepPressureTrim(-0.5)}
              className="px-1.5 py-0.5 bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-700 rounded-[2px] text-sky-200 cursor-pointer"
              title="Trim auto target pressure -0.5 bar"
            >
              -0.5b
            </button>
            <button
              type="button"
              disabled={blackout}
              onClick={() => onStepPressureTrim(0.5)}
              className="px-1.5 py-0.5 bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-700 rounded-[2px] text-amber-200 cursor-pointer"
              title="Trim auto target pressure +0.5 bar"
            >
              +0.5b
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-[9px] font-mono text-slate-400">
              <Flame className="w-2.5 h-2.5 text-amber-400" />
              <span>Heaters</span>
            </div>
            <div className="grid grid-cols-3 gap-0.5 bg-[#0D131C] p-0.5 border border-slate-800 rounded-[2px]">
              {(['off', 'auto', 'boost'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  disabled={blackout}
                  onClick={() => onChangeHeaterMode(mode)}
                  className={`py-0.5 text-[9px] font-mono uppercase rounded-[2px] transition-colors cursor-pointer disabled:opacity-40 ${
                    controls.heaterMode === mode
                      ? mode === 'boost'
                        ? 'bg-amber-600/30 text-amber-200 border border-amber-500/60'
                        : mode === 'auto'
                        ? 'bg-cyan-600/25 text-cyan-200 border border-cyan-500/50'
                        : 'bg-slate-700 text-slate-100 border border-slate-500'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-[9px] font-mono text-slate-400">
              <Droplets className="w-2.5 h-2.5 text-sky-400" />
              <span>Spray</span>
            </div>
            <div className="grid grid-cols-3 gap-0.5 bg-[#0D131C] p-0.5 border border-slate-800 rounded-[2px]">
              {(['off', 'auto', 'open'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  disabled={blackout}
                  onClick={() => onChangeSprayMode(mode)}
                  className={`py-0.5 text-[9px] font-mono uppercase rounded-[2px] transition-colors cursor-pointer disabled:opacity-40 ${
                    controls.sprayMode === mode
                      ? mode === 'open'
                        ? 'bg-sky-600/30 text-sky-200 border border-sky-500/60'
                        : mode === 'auto'
                        ? 'bg-cyan-600/25 text-cyan-200 border border-cyan-500/50'
                        : 'bg-slate-700 text-slate-100 border border-slate-500'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div
        title="Turbine Governor Valve controls steam sent to the generator to match Grid Demand."
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all ${
          tutorialStep === 4 || tutorialStep === 1
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-200">Turbine Governor</div>
            <div className="text-[9px] text-slate-400 leading-tight">
              Steam to generator ({blackout ? '--.-' : state.turbineValveActual.toFixed(1)}%)
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={blackout}
              onClick={() => onStepTurbineValve(-0.5)}
              className="px-1.5 py-1 text-[9px] font-mono bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-700 rounded-[2px] text-slate-200 cursor-pointer"
            >
              -0.5%
            </button>
            <button
              type="button"
              disabled={blackout}
              onClick={() => onStepTurbineValve(0.5)}
              className="px-1.5 py-1 text-[9px] font-mono bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-700 rounded-[2px] text-slate-200 cursor-pointer"
            >
              +0.5%
            </button>
          </div>
        </div>

        <input
          type="range"
          aria-label="Turbine governor valve opening"
          min={0}
          max={100}
          step={0.5}
          disabled={blackout}
          value={controls.turbineValve}
          onChange={(e) => onChangeTurbineValve(Number(e.target.value))}
          className="pwr-slider w-full"
        />

        <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px]">
            <Fan className="w-3 h-3 text-sky-400 shrink-0" />
            <span className="text-slate-300 font-medium">Condenser</span>
          </div>
          <button
            type="button"
            disabled={blackout}
            onClick={onToggleCondenserPump}
            className={`px-2 py-0.5 text-[10px] font-mono font-semibold border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
              controls.condenserPump
                ? 'bg-emerald-950/40 border-emerald-600/60 text-emerald-300 hover:bg-emerald-900/50'
                : 'bg-amber-950/40 border-amber-600/60 text-amber-300 hover:bg-amber-900/50'
            }`}
          >
            {controls.condenserPump ? 'Running' : 'Stopped'}
          </button>
        </div>

        <div className="pt-1 border-t border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="flex items-center gap-1 text-slate-300 font-medium">
              <Zap className="w-3 h-3 text-amber-400" />
              Grid Demand
            </span>
            <span className="font-mono font-semibold tabular-nums text-slate-100">
              {controls.gridDemand} MWe
            </span>
          </div>
          <input
            type="range"
            aria-label="Grid demand target megawatts"
            min={0}
            max={1200}
            step={25}
            disabled={blackout}
            value={controls.gridDemand}
            onChange={(e) => onChangeGridDemand(Number(e.target.value))}
            className="pwr-slider w-full"
          />
          <div
            className={`px-2 py-1 border rounded-[2px] flex items-center justify-between text-[9px] font-mono tabular-nums ${
              blackout
                ? 'bg-[#040608] border-rose-950 text-rose-500'
                : syncState === 'SYNCHRONIZED'
                ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-300'
                : syncState === 'UNDER-GEN'
                ? 'bg-amber-950/30 border-amber-700/50 text-amber-300'
                : 'bg-sky-950/30 border-sky-700/50 text-sky-300'
            }`}
          >
            <span className="flex items-center gap-1 font-semibold">
              {syncState === 'SYNCHRONIZED' && !blackout ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <AlertTriangle className="w-3 h-3" />
              )}
              {blackout ? 'GRID DISCONNECTED' : syncState}
            </span>
            <span>
              {blackout ? '0 MWe' : `${mwDelta >= 0 ? '+' : ''}${mwDelta.toFixed(0)} MWe`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
