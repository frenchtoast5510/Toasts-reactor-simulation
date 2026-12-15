import React from 'react';
import {
  Power,
  Flame,
  Droplets,
  Fan,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Wand2,
  Bot,
  Lock,
} from 'lucide-react';
import {
  ControlInputs,
  DerivedReactorLimits,
  FaultState,
  GridLoadMode,
  HeaterMode,
  MoeTolerancePreset,
  ReactorState,
  ReactorUpgrades,
  SprayMode,
  DEFAULT_REACTOR_UPGRADES,
  formatSimClock,
  getMoeToleranceMWe,
} from '../simulation/pwrPhysics';

import { DeviceLayout } from '../utils/deviceLayout';

interface LeftControlColumnProps {
  state: ReactorState;
  controls: ControlInputs;
  faults: FaultState;
  derivedLimits: DerivedReactorLimits;
  reactorAutoMode: boolean;
  onToggleReactorAutoMode: () => void;
  autoMatchGrid: boolean;
  onToggleAutoMatchGrid: () => void;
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
  onChangeGridLoadMode: (mode: GridLoadMode) => void;
  moeTolerance: MoeTolerancePreset;
  upgrades?: ReactorUpgrades;
  campaignActive?: boolean;
  refuelingActive: boolean;
  tutorialStep: number | null;
  deviceLayout?: DeviceLayout;
}

const NOTCH_STOPS = [0, 25, 50, 75, 100] as const;

interface NotchedRangeSliderProps {
  ariaLabel: string;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  value: number;
  isTouch?: boolean;
  onChange: (val: number) => void;
}

const NotchedRangeSlider: React.FC<NotchedRangeSliderProps> = ({
  ariaLabel,
  min,
  max,
  step,
  disabled,
  value,
  isTouch = false,
  onChange,
}) => (
  <div className="space-y-0.5">
    <input
      type="range"
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="pwr-slider w-full block"
    />
    <div className={isTouch ? 'px-[11px]' : 'px-[7px]'} aria-hidden="true">
      <div className="relative h-3.5 w-full select-none">
        {NOTCH_STOPS.map((pct) => (
          <div
            key={pct}
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
            style={{ left: `${pct}%` }}
          >
            <span
              className={`w-[1px] ${
                pct === 0 || pct === 50 || pct === 100
                  ? 'h-1.5 bg-slate-400/80'
                  : 'h-1 bg-slate-500/75'
              }`}
            />
            <span className="text-[8px] font-mono tabular-nums text-slate-400 leading-none mt-0.5">
              {pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const LeftControlColumn: React.FC<LeftControlColumnProps> = ({
  state,
  controls,
  faults,
  derivedLimits,
  reactorAutoMode,
  onToggleReactorAutoMode,
  autoMatchGrid,
  onToggleAutoMatchGrid,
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
  onChangeGridLoadMode,
  moeTolerance,
  upgrades = DEFAULT_REACTOR_UPGRADES,
  campaignActive = false,
  refuelingActive,
  tutorialStep,
  deviceLayout = 'pc',
}) => {
  const isTouch = deviceLayout === 'mobile' || deviceLayout === 'tablet';
  const isTv = deviceLayout === 'tv';
  const touchBtn = isTouch ? 'min-h-[44px]' : '';
  const blackout = state.coreFailed;
  const rodControlsDisabled =
    blackout || state.scramActive || faults.controlRodStuck || refuelingActive;
  const pumpControlsDisabled = blackout || faults.pumpTrip;

  const moeBandMWe = getMoeToleranceMWe(
    controls.gridDemand,
    moeTolerance,
    upgrades.moeGovernor
  );
  const moeMinMWe = Math.max(0, controls.gridDemand - moeBandMWe);
  const moeMaxMWe = Math.min(derivedLimits.maxGridDemand, controls.gridDemand + moeBandMWe);
  const mwDelta = state.electricalOutput - controls.gridDemand;
  const absDelta = Math.abs(mwDelta);
  const inMoeBand = !blackout && !faults.gridLoadRejection && absDelta <= moeBandMWe;
  const totalMoeTime = state.moeInBandTime + state.moeOutOfBandTime;
  const inBandPct =
    totalMoeTime > 0.5 ? Math.round((state.moeInBandTime / totalMoeTime) * 100) : 100;
  const syncState = faults.gridLoadRejection
    ? 'BREAKER TRIP'
    : inMoeBand
    ? 'IN BAND'
    : 'OUT OF BAND';

  return (
    <section
      aria-label="TWR-1 Primary and Secondary Operator Controls"
      className="bg-[#0B1017] border border-slate-800 rounded-[2px] p-2.5 flex flex-col justify-between gap-1.5 h-full min-h-0 min-w-0 overflow-y-auto"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 shrink-0 gap-2">
        <div className="min-w-0">
          <h2 className={`${isTv ? 'text-sm' : 'text-xs'} font-semibold uppercase tracking-wider text-slate-200 truncate`}>
            TWR-1 Operator Controls
          </h2>
          <div className={`${isTv ? 'text-xs' : 'text-[10px]'} font-mono tabular-nums text-cyan-300`}>
            {blackout ? 'UNPOWERED' : `SUBCOOL ${state.subcoolingMargin.toFixed(1)}°C`}
          </div>
        </div>
        {campaignActive ? (
          <span className="px-2 py-1 text-[10px] font-mono font-bold uppercase border border-emerald-600/70 bg-emerald-950/35 text-emerald-200 rounded-[2px] shrink-0">
            CAMPAIGN MANUAL
          </span>
        ) : (
          <button
            type="button"
            disabled={blackout}
            onClick={onToggleReactorAutoMode}
            title="Switch between manual control and automated supervisory Reactor Auto-Pilot"
            className={`flex items-center gap-1 px-2.5 py-1 ${touchBtn} ${isTv ? 'text-xs' : 'text-[10px]'} font-mono font-bold uppercase border rounded-[2px] shrink-0 transition-colors cursor-pointer disabled:opacity-40 ${
              reactorAutoMode && !blackout
                ? 'bg-emerald-600/35 border-emerald-400 text-emerald-100'
                : 'bg-[#121A24] hover:bg-[#192433] border-slate-600 text-slate-300'
            }`}
          >
            <Bot className="w-3 h-3" />
            <span>{reactorAutoMode ? 'AUTO-PILOT' : 'MANUAL'}</span>
          </button>
        )}
      </div>

      <div
        title="Control Rods absorb neutrons. Pull out (-%) to raise reactor power, push in (+%) to lower power. Shortcuts: [ and ]"
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all min-w-0 ${
          tutorialStep === 3
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-slate-800'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              Control Rod Bank
              {upgrades.crdDrive > 0 && (
                <span className="ml-1.5 text-[10px] font-mono text-emerald-300">
                  CRD Lv{upgrades.crdDrive}
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-300 leading-tight truncate">
              - % pulls out (power up) · + % pushes in
            </div>
          </div>
          <div className="text-right font-mono tabular-nums shrink-0">
            <div className="text-xs font-bold text-white">
              {blackout ? '--.--%' : `${state.rodInsertion.toFixed(2)}%`}
            </div>
            <div
              className={`text-[10px] font-semibold ${
                blackout
                  ? 'text-slate-600'
                  : state.reactivity > 40
                  ? 'text-amber-300'
                  : state.reactivity < -40
                  ? 'text-sky-300'
                  : 'text-emerald-300'
              }`}
            >
              {blackout
                ? '--- pcm'
                : `${state.reactivity >= 0 ? '+' : ''}${state.reactivity.toFixed(0)} pcm`}
            </div>
          </div>
        </div>

        <NotchedRangeSlider
          ariaLabel="Control rod bank insertion percentage"
          min={0}
          max={100}
          step={0.1}
          disabled={rodControlsDisabled}
          value={controls.targetRodInsertion}
          isTouch={isTouch}
          onChange={onChangeRodTarget}
        />

        <div className="grid grid-cols-6 gap-1">
          {([-2, -0.5, -0.1, 0.1, 0.5, 2] as const).map((delta) => (
            <button
              key={delta}
              type="button"
              disabled={rodControlsDisabled}
              onClick={() => onStepRodTarget(delta)}
              className={`py-1 ${touchBtn} text-[10px] font-mono font-semibold bg-[#121A24] hover:bg-[#1A2636] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-600 rounded-[2px] cursor-pointer ${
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
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all min-w-0 ${
          tutorialStep === 1
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              Primary Coolant Pump
              {upgrades.rcpCooling > 0 && (
                <span className="ml-1.5 text-[10px] font-mono text-emerald-300">
                  RCP Lv{upgrades.rcpCooling}
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-300 leading-tight truncate">
              Flow {blackout ? '--.-' : state.effectiveFlowPct.toFixed(1)}% · Speed{' '}
              {blackout ? '--.-' : state.pumpSpeed.toFixed(0)}%
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={pumpControlsDisabled}
              onClick={() => onStepPumpTarget(-0.5)}
              className={`px-2 py-1 ${touchBtn} text-[10px] font-mono bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-600 rounded-[2px] text-slate-100 cursor-pointer`}
            >
              -0.5
            </button>
            <button
              type="button"
              disabled={pumpControlsDisabled}
              onClick={() => onStepPumpTarget(0.5)}
              className={`px-2 py-1 ${touchBtn} text-[10px] font-mono bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-600 rounded-[2px] text-slate-100 cursor-pointer`}
            >
              +0.5
            </button>
            <button
              type="button"
              disabled={blackout}
              onClick={onTogglePumpTrip}
              className={`flex items-center gap-1 px-2.5 py-1 ${touchBtn} text-[10px] font-mono font-semibold border rounded-[2px] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                faults.pumpTrip
                  ? 'bg-emerald-950/50 border-emerald-500 text-emerald-200 hover:bg-emerald-900/60'
                  : 'bg-rose-950/45 border-rose-600 text-rose-200 hover:bg-rose-900/50'
              }`}
            >
              <Power className="w-3 h-3" />
              <span>{faults.pumpTrip ? 'Start' : 'Trip'}</span>
            </button>
          </div>
        </div>
        <NotchedRangeSlider
          ariaLabel="Primary coolant pump speed"
          min={0}
          max={100}
          step={0.5}
          disabled={pumpControlsDisabled}
          value={controls.targetPumpSpeed}
          isTouch={isTouch}
          onChange={onChangePumpTarget}
        />
      </div>

      <div
        title="Pressurizer keeps water from boiling. Heaters raise primary pressure; Pressure Relief lowers primary pressure."
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all min-w-0 ${
          tutorialStep === 2 || tutorialStep === 4
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              Pressurizer
              {upgrades.pressurizerControl > 0 && (
                <span className="ml-1.5 text-[10px] font-mono text-emerald-300">
                  PZR Lv{upgrades.pressurizerControl}
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-300 leading-tight truncate">
              Heaters raise · Pressure Relief lowers
            </div>
          </div>
          <div className="flex items-center gap-1 font-mono text-[10px] tabular-nums shrink-0">
            <button
              type="button"
              disabled={blackout}
              onClick={() => onStepPressureTrim(-0.5)}
              className={`px-2 py-0.5 ${touchBtn} bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-600 rounded-[2px] text-sky-200 cursor-pointer`}
              title="Trim auto target pressure -0.5 bar"
            >
              -0.5b
            </button>
            <button
              type="button"
              disabled={blackout}
              onClick={() => onStepPressureTrim(0.5)}
              className={`px-2 py-0.5 ${touchBtn} bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-600 rounded-[2px] text-amber-200 cursor-pointer`}
              title="Trim auto target pressure +0.5 bar"
            >
              +0.5b
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-[10px] font-mono text-slate-300">
              <Flame className="w-3 h-3 text-amber-400" />
              <span>Heaters {faults.pressurizerFault ? '(FAULT)' : ''}</span>
            </div>
            <div className="grid grid-cols-3 gap-0.5 bg-[#0D131C] p-0.5 border border-slate-700 rounded-[2px]">
              {(['off', 'auto', 'boost'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  disabled={blackout}
                  onClick={() => onChangeHeaterMode(mode)}
                  className={`py-1 ${touchBtn} text-[10px] font-mono font-semibold uppercase rounded-[2px] transition-colors cursor-pointer disabled:opacity-40 ${
                    controls.heaterMode === mode
                      ? mode === 'boost'
                        ? 'bg-amber-600/35 text-amber-100 border border-amber-400'
                        : mode === 'auto'
                        ? 'bg-cyan-600/30 text-cyan-100 border border-cyan-400'
                        : 'bg-slate-700 text-white border border-slate-400'
                      : 'text-slate-300 hover:text-white border border-transparent'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-[10px] font-mono text-slate-300">
              <Droplets className="w-3 h-3 text-sky-400" />
              <span>Pressure Relief</span>
            </div>
            <div className="grid grid-cols-3 gap-0.5 bg-[#0D131C] p-0.5 border border-slate-700 rounded-[2px]">
              {(['off', 'auto', 'open'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  disabled={blackout}
                  onClick={() => onChangeSprayMode(mode)}
                  className={`py-1 ${touchBtn} text-[10px] font-mono font-semibold uppercase rounded-[2px] transition-colors cursor-pointer disabled:opacity-40 ${
                    controls.sprayMode === mode
                      ? mode === 'open'
                        ? 'bg-sky-600/35 text-sky-100 border border-sky-400'
                        : mode === 'auto'
                        ? 'bg-cyan-600/30 text-cyan-100 border border-cyan-400'
                        : 'bg-slate-700 text-white border border-slate-400'
                      : 'text-slate-300 hover:text-white border border-transparent'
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
        className={`border rounded-[2px] p-2 space-y-1.5 transition-all min-w-0 ${
          tutorialStep === 5 || tutorialStep === 1
            ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.4)]'
            : 'bg-[#080C12] border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              Turbine Governor
              {upgrades.turbineOutputBoost > 0 && (
                <span className="ml-1.5 text-[10px] font-mono text-cyan-300">
                  GEN Lv{upgrades.turbineOutputBoost}
                </span>
              )}
              {upgrades.moeGovernor > 0 && (
                <span className="ml-1.5 text-[10px] font-mono text-emerald-300">
                  MOE Lv{upgrades.moeGovernor}
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-300 leading-tight truncate">
              Valve {blackout ? '--.-' : state.turbineValveActual.toFixed(1)}% · Steam to turbine
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={blackout}
              onClick={onToggleAutoMatchGrid}
              title="Automatically trim Turbine Governor Valve to match Grid Demand"
              className={`flex items-center gap-1 px-2 py-1 ${touchBtn} text-[10px] font-mono font-semibold border rounded-[2px] transition-colors cursor-pointer disabled:opacity-40 ${
                autoMatchGrid || reactorAutoMode
                  ? 'bg-emerald-600/35 border-emerald-400 text-emerald-100'
                  : 'bg-[#121A24] hover:bg-[#192433] border-slate-600 text-cyan-200'
              }`}
            >
              <Wand2 className="w-3 h-3" />
              <span>Auto-Match</span>
            </button>
            <button
              type="button"
              disabled={blackout}
              onClick={() => onStepTurbineValve(-0.5)}
              className={`px-2 py-1 ${touchBtn} text-[10px] font-mono bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-600 rounded-[2px] text-slate-100 cursor-pointer`}
            >
              -0.5
            </button>
            <button
              type="button"
              disabled={blackout}
              onClick={() => onStepTurbineValve(0.5)}
              className={`px-2 py-1 ${touchBtn} text-[10px] font-mono bg-[#121A24] hover:bg-[#192433] disabled:opacity-40 border border-slate-600 rounded-[2px] text-slate-100 cursor-pointer`}
            >
              +0.5
            </button>
          </div>
        </div>

        <NotchedRangeSlider
          ariaLabel="Turbine governor valve opening"
          min={0}
          max={100}
          step={0.5}
          disabled={blackout}
          value={controls.turbineValve}
          isTouch={isTouch}
          onChange={onChangeTurbineValve}
        />

        <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px]">
            <Fan className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="text-slate-200 font-medium">Condenser Pump</span>
          </div>
          <button
            type="button"
            disabled={blackout}
            onClick={onToggleCondenserPump}
            className={`px-3 py-0.5 ${touchBtn} text-[10px] font-mono font-semibold border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
              controls.condenserPump
                ? 'bg-emerald-950/50 border-emerald-500 text-emerald-200 hover:bg-emerald-900/50'
                : 'bg-amber-950/50 border-amber-500 text-amber-200 hover:bg-amber-900/50'
            }`}
          >
            {controls.condenserPump ? 'Running' : 'Stopped'}
          </button>
        </div>

        <div className="pt-1 border-t border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between text-[11px] gap-1">
            <span className="flex items-center gap-1 text-slate-200 font-medium truncate">
              <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">
                Grid Demand (0-{derivedLimits.maxGridDemand >= 1000 ? `${(derivedLimits.maxGridDemand / 1000).toFixed(2)} GW` : `${derivedLimits.maxGridDemand} MWe`})
              </span>
            </span>
            <span className="font-mono font-bold tabular-nums text-white shrink-0">
              {controls.gridDemand >= 1000
                ? `${(controls.gridDemand / 1000).toFixed(2)} GW (${controls.gridDemand} MWe)`
                : `${controls.gridDemand} MWe`}
            </span>
          </div>
          <NotchedRangeSlider
            ariaLabel="Grid demand target megawatts"
            min={0}
            max={derivedLimits.maxGridDemand}
            step={25}
            disabled={blackout || campaignActive || controls.gridLoadMode !== 'manual'}
            value={Math.min(derivedLimits.maxGridDemand, controls.gridDemand)}
            isTouch={isTouch}
            onChange={onChangeGridDemand}
          />

          {campaignActive ? (
            <div className="px-2 py-1 bg-[#0D131C] border border-slate-700 rounded-[2px] flex items-center justify-between text-[10px] font-mono text-slate-300">
              <span className="flex items-center gap-1 text-emerald-300 font-semibold">
                <Lock className="w-3 h-3 shrink-0" />
                <span>CONTRACT LOCKED</span>
              </span>
              <span>Mode: {controls.gridLoadMode.toUpperCase()}</span>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1">
              {([
                { id: 'manual', label: 'Manual Fixed' },
                { id: 'dynamic', label: 'Dynamic Swings' },
                { id: 'ramp', label: 'Peak Ramp' },
              ] as const).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  disabled={blackout}
                  onClick={() => onChangeGridLoadMode(mode.id)}
                  className={`py-0.5 px-1 ${touchBtn} text-[10px] font-mono font-semibold border rounded-[2px] transition-colors cursor-pointer disabled:opacity-40 truncate ${
                    controls.gridLoadMode === mode.id
                      ? 'bg-cyan-600/35 border-cyan-400 text-cyan-100'
                      : 'bg-[#0D131C] border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          )}

          <div
            className={`px-2 py-1.5 border rounded-[2px] space-y-1 text-[10px] font-mono tabular-nums ${
              blackout || faults.gridLoadRejection
                ? 'bg-[#12070B] border-rose-700 text-rose-300'
                : inMoeBand
                ? 'bg-emerald-950/35 border-emerald-600/70 text-emerald-200'
                : 'bg-amber-950/35 border-amber-600/70 text-amber-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 font-semibold">
                {inMoeBand ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{blackout ? 'GRID DISCONNECTED' : `MOE: ${syncState}`}</span>
              </span>
              <span>
                {blackout ? '0 MWe' : `${mwDelta >= 0 ? '+' : ''}${mwDelta.toFixed(0)} MWe`}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] text-slate-300 border-t border-slate-800/70 pt-1">
              <span>
                Target {controls.gridDemand} +/- {moeBandMWe} MWe ({moeMinMWe}-{moeMaxMWe})
              </span>
              <span>
                In {formatSimClock(state.moeInBandTime)} · Out {formatSimClock(state.moeOutOfBandTime)} ({inBandPct}%)
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
