import React, { useState } from 'react';
import { Flame, Fuel, CheckCircle2, Snowflake } from 'lucide-react';
import {
  DerivedReactorLimits,
  FaultState,
  MoeTolerancePreset,
  ReactorState,
  RefuelStage,
  TelemetryPoint,
  checkRefuelReadiness,
  getMoeToleranceMWe,
} from '../simulation/pwrPhysics';
import { RadialGauge } from './RadialGauge';
import { ReactorLoopSchematic } from './ReactorLoopSchematic';

import { DeviceLayout } from '../utils/deviceLayout';

interface CenterTelemetryPanelProps {
  state: ReactorState;
  gridDemand: number;
  moeTolerance: MoeTolerancePreset;
  moeUpgradeLevel?: number;
  faults: FaultState;
  derivedLimits: DerivedReactorLimits;
  history: TelemetryPoint[];
  flowPhase: number;
  steamPhase: number;
  turbineAngle: number;
  blowoutProgress: number;
  tutorialStep: number | null;
  prepForRefuel?: boolean;
  refuelStage?: RefuelStage;
  onTogglePrepForRefuel?: () => void;
  onStartRefuel?: () => void;
  onOpenRefuel: () => void;
  deviceLayout?: DeviceLayout;
  sectionFilter?: 'all' | 'gauges' | 'schematic';
}

export const CenterTelemetryPanel: React.FC<CenterTelemetryPanelProps> = ({
  state,
  gridDemand,
  moeTolerance,
  moeUpgradeLevel = 0,
  faults,
  derivedLimits,
  history,
  flowPhase,
  steamPhase,
  turbineAngle,
  blowoutProgress,
  tutorialStep,
  prepForRefuel = false,
  refuelStage = null,
  onTogglePrepForRefuel,
  onStartRefuel,
  onOpenRefuel,
  deviceLayout = 'pc',
  sectionFilter = 'all',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [visibleSeries, setVisibleSeries] = useState({
    power: true,
    temp: true,
    pressure: true,
  });

  const offline = state.coreFailed;
  const displayOutletTemp = state.coreOutletTemp + state.sensorOutletTempOffset;
  const displayPressure = state.primaryPressure + state.sensorPressureOffset;

  const width = 460;
  const height = 190;
  const padL = 38;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const latestT = history.length > 0 ? history[history.length - 1].t : state.simTime;
  const windowStart = Math.max(0, latestT - 120);
  const windowEnd = Math.max(120, latestT);

  const xForTime = (t: number) =>
    padL + ((t - windowStart) / Math.max(1, windowEnd - windowStart)) * plotW;

  const pSpan = Math.max(1, derivedLimits.powerMax - derivedLimits.powerMin);
  const tSpan = Math.max(1, derivedLimits.tempMax - derivedLimits.tempMin);
  const prSpan = Math.max(1, derivedLimits.pressureMax - derivedLimits.pressureMin);

  const yPower = (p: number) =>
    padT +
    plotH -
    ((Math.max(derivedLimits.powerMin, Math.min(derivedLimits.powerMax, p)) -
      derivedLimits.powerMin) /
      pSpan) *
      plotH;
  const yTemp = (c: number) =>
    padT +
    plotH -
    ((Math.max(derivedLimits.tempMin, Math.min(derivedLimits.tempMax, c)) -
      derivedLimits.tempMin) /
      tSpan) *
      plotH;
  const yPress = (b: number) =>
    padT +
    plotH -
    ((Math.max(derivedLimits.pressureMin, Math.min(derivedLimits.pressureMax, b)) -
      derivedLimits.pressureMin) /
      prSpan) *
      plotH;

  const buildPath = (
    accessor: (pt: TelemetryPoint) => number,
    yFn: (v: number) => number
  ) => {
    if (history.length < 2) return '';
    return history
      .map(
        (pt, i) =>
          `${i === 0 ? 'M' : 'L'} ${xForTime(pt.t).toFixed(1)} ${yFn(accessor(pt)).toFixed(1)}`
      )
      .join(' ');
  };

  const powerPath = !offline && visibleSeries.power ? buildPath((d) => d.power, yPower) : '';
  const tempPath = !offline && visibleSeries.temp ? buildPath((d) => d.outletTemp, yTemp) : '';
  const pressPath = !offline && visibleSeries.pressure ? buildPath((d) => d.pressure, yPress) : '';

  const hoveredPoint =
    !offline && hoverIdx !== null && history[hoverIdx] ? history[hoverIdx] : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (offline || history.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const targetT =
      windowStart + ((relX - padL) / plotW) * (windowEnd - windowStart);

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < history.length; i++) {
      const dist = Math.abs(history[i].t - targetT);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);
  };

  const toggleSeries = (key: keyof typeof visibleSeries) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isTv = deviceLayout === 'tv';
  const isTouch = deviceLayout === 'mobile' || deviceLayout === 'tablet';
  const showGauges = sectionFilter === 'all' || sectionFilter === 'gauges';
  const showSchematic = sectionFilter === 'all' || sectionFilter === 'schematic';
  const showBottomStats = sectionFilter === 'all' || sectionFilter === 'gauges';

  const moeBandMWe = getMoeToleranceMWe(gridDemand, moeTolerance, moeUpgradeLevel);
  const moeBandMin = Math.max(0, gridDemand - moeBandMWe);
  const moeBandMax = Math.min(derivedLimits.maxElectricalMWe, gridDemand + moeBandMWe);
  const moeInBand =
    !offline &&
    !faults.gridLoadRejection &&
    Math.abs(state.electricalOutput - gridDemand) <= moeBandMWe;

  const refuelReadiness = checkRefuelReadiness(state);
  const showRefuelButton = !offline && state.coreFuel < 95;
  const fuelWarn = !offline && state.coreFuel < 35;
  const fuelCritical = !offline && state.coreFuel < 15;
  const fuelColorClass = offline
    ? 'text-slate-600'
    : fuelCritical
    ? 'text-rose-400'
    : fuelWarn
    ? 'text-amber-300'
    : 'text-emerald-300';

  const maxGenGwLabel = `${(derivedLimits.maxElectricalMWe / 1000).toFixed(2)} GW`;

  const tempTrendSymbol =
    state.tempTrend === 'up'
      ? '▲ HEATING'
      : state.tempTrend === 'down'
      ? '▼ COOLING'
      : '- STEADY';
  const tempTrendClass =
    state.tempTrend === 'up'
      ? 'text-amber-300'
      : state.tempTrend === 'down'
      ? 'text-sky-300'
      : 'text-emerald-300';

  const handleQuickRefuelClick = () => {
    if (refuelReadiness.canRefuel && onStartRefuel && refuelStage === null) {
      onStartRefuel();
    } else {
      onOpenRefuel();
    }
  };

  return (
    <section
      aria-label="TWR-1 Live Telemetry, Loop Schematic, and Trend Graph"
      className={`border rounded-[2px] p-2.5 flex flex-col justify-between gap-2 h-full min-h-0 min-w-0 transition-colors ${
        offline
          ? 'bg-[#05070A] border-rose-950/80'
          : 'bg-[#0B1017] border-slate-800'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-1.5 shrink-0">
        <h2 className={`${isTv ? 'text-sm' : 'text-xs'} font-semibold uppercase tracking-wider text-slate-200`}>
          {sectionFilter === 'schematic'
            ? 'TWR-1 Loop Schematic & 120s Trend'
            : 'TWR-1 Core Telemetry & Schematic'}
        </h2>
        <div className={`flex flex-wrap items-center gap-2 ${isTv ? 'text-xs' : 'text-[11px]'} font-mono tabular-nums`}>
          <span
            className={
              offline
                ? 'text-slate-600'
                : state.reactivity > 40
                ? 'text-amber-300 font-semibold'
                : state.reactivity < -40
                ? 'text-sky-300 font-semibold'
                : 'text-emerald-300 font-semibold'
            }
          >
            NET REACTIVITY:{' '}
            {offline
              ? '---'
              : `${state.reactivity >= 0 ? '+' : ''}${state.reactivity.toFixed(0)} pcm`}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className={offline ? 'text-slate-600' : `font-semibold ${tempTrendClass}`}>
            TREND: {offline ? '---' : tempTrendSymbol}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className={`font-semibold ${fuelColorClass}`}>
            FUEL: {offline ? '--.-%' : `${state.coreFuel.toFixed(1)}%`}
          </span>
          {showRefuelButton && (
            <button
              type="button"
              onClick={handleQuickRefuelClick}
              title={
                refuelReadiness.canRefuel
                  ? 'Core meets refuel conditions. Click to refuel immediately.'
                  : 'Open Core Refueling checklist and Prep for Refuel helper.'
              }
              className={`${isTouch ? 'min-h-[38px] px-2.5' : 'px-2 py-0.5'} text-[10px] font-mono font-bold uppercase rounded-[2px] border flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                refuelStage !== null
                  ? 'bg-cyan-600/35 border-cyan-400 text-cyan-100'
                  : refuelReadiness.canRefuel
                  ? 'bg-emerald-600/35 hover:bg-emerald-500/45 border-emerald-400 text-emerald-100'
                  : fuelWarn
                  ? 'bg-amber-600/35 hover:bg-amber-500/45 border-amber-400 text-amber-100'
                  : 'bg-[#121A24] hover:bg-[#192433] border-slate-600 text-cyan-200'
              }`}
            >
              <Fuel className="w-3 h-3 shrink-0" />
              <span>
                {refuelStage !== null
                  ? 'REFUELING...'
                  : refuelReadiness.canRefuel
                  ? 'REFUEL NOW'
                  : 'REFUEL CORE'}
              </span>
            </button>
          )}
        </div>
      </div>

      {(fuelWarn || prepForRefuel) && !offline && (
        <div
          className={`border rounded-[2px] px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono shrink-0 ${
            fuelCritical
              ? 'bg-rose-950/55 border-rose-400/90'
              : prepForRefuel
              ? 'bg-cyan-950/50 border-cyan-400/80'
              : 'bg-amber-950/55 border-amber-400/80'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
            <span className="flex items-center gap-1.5 font-semibold text-amber-100">
              {prepForRefuel ? (
                <Snowflake className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              ) : (
                <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              )}
              <span>
                {prepForRefuel
                  ? 'PREP FOR REFUEL ACTIVE'
                  : `LOW CORE FUEL (${state.coreFuel.toFixed(1)}%)`}
              </span>
            </span>
            <span className={refuelReadiness.powerZero ? 'text-emerald-300' : 'text-amber-200'}>
              {refuelReadiness.powerZero ? '✓' : '·'} Pwr &lt;=15%
            </span>
            <span className={refuelReadiness.rodsInserted ? 'text-emerald-300' : 'text-amber-200'}>
              {refuelReadiness.rodsInserted ? '✓' : '·'} Rods &gt;=60%
            </span>
            <span className={refuelReadiness.tempSafe ? 'text-emerald-300' : 'text-amber-200'}>
              {refuelReadiness.tempSafe ? '✓' : '·'} Temp &lt;180°C
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onTogglePrepForRefuel && !refuelReadiness.canRefuel && refuelStage === null && (
              <button
                type="button"
                onClick={onTogglePrepForRefuel}
                className={`${isTouch ? 'min-h-[40px] px-2.5' : 'px-2 py-1'} border text-[10px] font-bold uppercase rounded-[2px] flex items-center gap-1 cursor-pointer ${
                  prepForRefuel
                    ? 'bg-cyan-600/40 border-cyan-300 text-white'
                    : 'bg-[#121A24] hover:bg-[#1B2638] border-cyan-500/80 text-cyan-200'
                }`}
              >
                <Snowflake className="w-3 h-3" />
                <span>{prepForRefuel ? 'Stop Prep' : 'Prep for Refuel'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleQuickRefuelClick}
              className={`${isTouch ? 'min-h-[40px] px-3' : 'px-2.5 py-1'} border text-[10px] font-bold uppercase rounded-[2px] flex items-center gap-1 cursor-pointer shrink-0 ${
                refuelReadiness.canRefuel
                  ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white'
                  : 'bg-amber-500/25 hover:bg-amber-500/35 border-amber-300 text-amber-100'
              }`}
            >
              {refuelReadiness.canRefuel ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <Fuel className="w-3.5 h-3.5" />
              )}
              <span>{refuelReadiness.canRefuel ? 'Refuel Core Now' : 'Refuel Panel'}</span>
            </button>
          </div>
        </div>
      )}

      {showGauges && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0 min-w-0">
          <RadialGauge
            label="Thermal Power"
            value={state.thermalPower}
            unit="%"
            min={derivedLimits.powerMin}
            max={derivedLimits.powerMax}
            safeMin={derivedLimits.powerSafeMin}
            safeMax={derivedLimits.powerSafeMax}
            warnThreshold={derivedLimits.powerWarn}
            lowWarnThreshold={derivedLimits.powerMin > 0 ? derivedLimits.powerMin : undefined}
            critThreshold={derivedLimits.scramPower}
            trend={state.powerTrend}
            hint={`Safe: ${derivedLimits.powerSafeMin}-${derivedLimits.powerSafeMax}% · Trip ${derivedLimits.scramPower}%`}
            tooltip={`Reactor heat output. Green arc marks safe zone (${derivedLimits.powerSafeMin}-${derivedLimits.powerSafeMax}%). Auto SCRAM trips at or above ${derivedLimits.scramPower}%.`}
            accentColor="cyan"
            offline={offline}
            flutterIntensity={blowoutProgress}
            highlighted={tutorialStep === 3 || tutorialStep === 4}
            tvScaled={isTv}
          />
          <RadialGauge
            label="Core Outlet Temp"
            value={displayOutletTemp}
            unit="°C"
            min={derivedLimits.tempMin}
            max={derivedLimits.tempMax}
            safeMin={derivedLimits.tempSafeMin}
            safeMax={derivedLimits.tempSafeMax}
            warnThreshold={derivedLimits.tempWarn}
            lowWarnThreshold={derivedLimits.tempMin > 30 ? derivedLimits.tempMin : undefined}
            critThreshold={derivedLimits.scramTemp}
            trend={state.tempTrend}
            hint={`Safe: ${derivedLimits.tempSafeMin}-${derivedLimits.tempSafeMax}°C`}
            tooltip={`Water temperature exiting the reactor core. Keep in green arc (${derivedLimits.tempSafeMin}-${derivedLimits.tempSafeMax}°C). SCRAM at ${derivedLimits.scramTemp}°C, melting at ${derivedLimits.meltdownTemp}°C.`}
            accentColor="amber"
            sensorWarning={faults.sensorDrift}
            offline={offline}
            flutterIntensity={blowoutProgress}
            highlighted={tutorialStep === 4}
            tvScaled={isTv}
          />
          <RadialGauge
            label="Primary Pressure"
            value={displayPressure}
            unit="bar"
            min={derivedLimits.pressureMin}
            max={derivedLimits.pressureMax}
            safeMin={derivedLimits.pressureSafeMin}
            safeMax={derivedLimits.pressureSafeMax}
            warnThreshold={derivedLimits.pressureWarn}
            lowWarnThreshold={derivedLimits.pressureMin > 0 ? derivedLimits.pressureMin : undefined}
            critThreshold={derivedLimits.scramPressure}
            trend={state.pressureTrend}
            hint={`Safe: ${derivedLimits.pressureSafeMin}-${derivedLimits.pressureSafeMax}b`}
            tooltip={`Pressurized loop pressure prevents coolant boiling. Keep in green arc (${derivedLimits.pressureSafeMin}-${derivedLimits.pressureSafeMax} bar). SCRAM at ${derivedLimits.scramPressure} bar, blowout at ${derivedLimits.rupturePressure} bar.`}
            accentColor="sky"
            sensorWarning={faults.sensorDrift}
            offline={offline}
            flutterIntensity={blowoutProgress}
            highlighted={tutorialStep === 2 || tutorialStep === 4}
            tvScaled={isTv}
          />
          <RadialGauge
            label="Electrical Output"
            value={state.electricalOutput}
            unit="MWe"
            displayValue={
              state.electricalOutput >= 999.5
                ? (state.electricalOutput / 1000).toFixed(2)
                : undefined
            }
            displayUnit={state.electricalOutput >= 999.5 ? 'GW' : undefined}
            min={0}
            max={derivedLimits.maxElectricalMWe}
            maxLabel={maxGenGwLabel}
            safeMin={derivedLimits.electricalSafeMin}
            safeMax={derivedLimits.electricalSafeMax}
            targetMarker={gridDemand}
            bandMin={moeBandMin}
            bandMax={moeBandMax}
            statusBadge={
              !offline
                ? faults.gridLoadRejection
                  ? { text: 'TRIP', tone: 'rose' }
                  : moeInBand
                  ? { text: 'IN BAND', tone: 'emerald' }
                  : { text: 'OUT OF BAND', tone: 'amber' }
                : undefined
            }
            hint={`Tgt ${gridDemand} +/- ${moeBandMWe} MWe`}
            tooltip={`Rated ${maxGenGwLabel} (${derivedLimits.maxElectricalMWe} MWe) generator output. Active MOE target band: ${moeBandMin}-${moeBandMax} MWe (Target ${gridDemand} +/- ${moeBandMWe} MWe).`}
            decimals={0}
            accentColor="emerald"
            offline={offline}
            highlighted={tutorialStep === 5}
            tvScaled={isTv}
          />
        </div>
      )}

      {showSchematic && (
        <div
          className={`grid grid-cols-1 ${
            deviceLayout === 'tablet' ? 'gap-2.5' : 'xl:grid-cols-12 gap-2.5'
          } flex-1 min-h-0 min-w-0`}
        >
          <div className={`${deviceLayout === 'tablet' ? '' : 'xl:col-span-5'} min-h-0 min-w-0 flex flex-col`}>
            <ReactorLoopSchematic
              state={state}
              faults={faults}
              flowPhase={flowPhase}
              steamPhase={steamPhase}
              turbineAngle={turbineAngle}
              blowoutProgress={blowoutProgress}
              onOpenRefuel={handleQuickRefuelClick}
            />
          </div>

          <div
            className={`${deviceLayout === 'tablet' ? '' : 'xl:col-span-7'} border rounded-[2px] p-2.5 flex flex-col justify-between min-h-0 min-w-0 ${
              offline
                ? 'bg-[#040608] border-rose-950/80'
                : 'bg-[#070A0F] border-slate-800 crt-grid'
            }`}
          >
            {offline ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="text-sm font-mono font-bold tracking-widest uppercase text-rose-500">
                  INSTRUMENT FAULT / SIGNAL LOST
                </div>
                <div className="mt-1 text-xs font-mono text-slate-400">
                  PRIMARY INSTRUMENT BUS UNPOWERED
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                  <div>
                    <div className="text-xs font-semibold text-slate-100">
                      TWR-1 Rolling 120s Trend
                    </div>
                    <div className="text-[10px] font-mono text-slate-300">
                      Pwr {derivedLimits.powerMin}-{derivedLimits.powerMax}% · Temp {derivedLimits.tempMin}-{derivedLimits.tempMax}°C · Press {derivedLimits.pressureMin}-{derivedLimits.pressureMax}b
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => toggleSeries('power')}
                      className={`${isTouch ? 'min-h-[44px] px-3' : 'px-2 py-0.5'} border rounded-[2px] transition-opacity cursor-pointer ${
                        visibleSeries.power
                          ? 'border-cyan-500/70 bg-cyan-950/50 text-cyan-200'
                          : 'border-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      Pwr
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSeries('temp')}
                      className={`${isTouch ? 'min-h-[44px] px-3' : 'px-2 py-0.5'} border rounded-[2px] transition-opacity cursor-pointer ${
                        visibleSeries.temp
                          ? 'border-amber-500/70 bg-amber-950/50 text-amber-200'
                          : 'border-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      Temp
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSeries('pressure')}
                      className={`${isTouch ? 'min-h-[44px] px-3' : 'px-2 py-0.5'} border rounded-[2px] transition-opacity cursor-pointer ${
                        visibleSeries.pressure
                          ? 'border-emerald-500/70 bg-emerald-950/50 text-emerald-200'
                          : 'border-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      Press
                    </button>
                  </div>
                </div>

                <div className="relative flex-1 flex flex-col justify-center min-h-0">
                  <svg
                    viewBox={`0 0 ${width} ${height}`}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={() => setHoverIdx(null)}
                    className="w-full h-auto max-h-[210px] cursor-crosshair select-none"
                    role="img"
                    aria-label="120-second multi-line trend chart of thermal power, core outlet temperature, and primary pressure"
                  >
                    {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                      const y = padT + plotH * (1 - frac);
                      return (
                        <g key={frac}>
                          <line
                            x1={padL}
                            y1={y}
                            x2={width - padR}
                            y2={y}
                            stroke="#1e293b"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={padL - 5}
                            y={y + 3}
                            textAnchor="end"
                            fontSize="9"
                            fill="#94a3b8"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {Math.round(frac * 100)}%
                          </text>
                        </g>
                      );
                    })}

                    {[-120, -90, -60, -30, 0].map((offset) => {
                      const x = padL + ((120 + offset) / 120) * plotW;
                      return (
                        <g key={offset}>
                          <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#1e293b" />
                          <text
                            x={x}
                            y={height - 5}
                            textAnchor="middle"
                            fontSize="9"
                            fill="#94a3b8"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {offset === 0 ? 'NOW' : `${offset}s`}
                          </text>
                        </g>
                      );
                    })}

                    <line
                      x1={padL}
                      y1={yPower(derivedLimits.scramPower)}
                      x2={width - padR}
                      y2={yPower(derivedLimits.scramPower)}
                      stroke="rgba(239, 68, 68, 0.45)"
                      strokeDasharray="4 4"
                    />

                    {powerPath && (
                      <path
                        d={powerPath}
                        fill="none"
                        stroke="#22d3ee"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    )}
                    {tempPath && (
                      <path
                        d={tempPath}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    )}
                    {pressPath && (
                      <path
                        d={pressPath}
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    )}

                    {hoveredPoint && (
                      <g>
                        <line
                          x1={xForTime(hoveredPoint.t)}
                          y1={padT}
                          x2={xForTime(hoveredPoint.t)}
                          y2={padT + plotH}
                          stroke="#cbd5e1"
                          strokeWidth="1"
                          strokeDasharray="2 2"
                        />
                        {visibleSeries.power && (
                          <circle
                            cx={xForTime(hoveredPoint.t)}
                            cy={yPower(hoveredPoint.power)}
                            r="3.2"
                            fill="#22d3ee"
                          />
                        )}
                        {visibleSeries.temp && (
                          <circle
                            cx={xForTime(hoveredPoint.t)}
                            cy={yTemp(hoveredPoint.outletTemp)}
                            r="3.2"
                            fill="#f59e0b"
                          />
                        )}
                        {visibleSeries.pressure && (
                          <circle
                            cx={xForTime(hoveredPoint.t)}
                            cy={yPress(hoveredPoint.pressure)}
                            r="3.2"
                            fill="#10b981"
                          />
                        )}
                      </g>
                    )}
                  </svg>

                  <div className="mt-1 px-2.5 py-1 bg-[#0D131C] border border-slate-700 rounded-[2px] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                    {hoveredPoint ? (
                      <>
                        <span className="text-slate-300">T+{hoveredPoint.t.toFixed(1)}s</span>
                        <span className="text-cyan-300">Pwr {hoveredPoint.power.toFixed(1)}%</span>
                        <span className="text-amber-300">Temp {hoveredPoint.outletTemp.toFixed(1)}°C</span>
                        <span className="text-emerald-300">Press {hoveredPoint.pressure.toFixed(1)}b</span>
                      </>
                    ) : (
                      <span className="text-slate-300">
                        Hover chart trace for point-in-time TWR-1 readout
                      </span>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showBottomStats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-1.5 shrink-0 min-w-0">
          <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px] min-w-0">
            <div className={`${isTv ? 'text-xs' : 'text-[10px]'} font-mono uppercase text-slate-400 truncate`}>Core Inlet</div>
            <div className={`${isTv ? 'text-sm' : 'text-xs'} font-mono font-bold tabular-nums text-sky-300 truncate`}>
              {offline ? '--.-' : `${state.coreInletTemp.toFixed(1)}°C`}
            </div>
          </div>
          <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px] min-w-0">
            <div className={`${isTv ? 'text-xs' : 'text-[10px]'} font-mono uppercase text-slate-400 truncate`}>Core ΔT</div>
            <div className={`${isTv ? 'text-sm' : 'text-xs'} font-mono font-bold tabular-nums text-slate-100 truncate`}>
              {offline ? '--.-' : `${(state.coreOutletTemp - state.coreInletTemp).toFixed(1)}°C`}
            </div>
          </div>
          <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px] min-w-0">
            <div className={`${isTv ? 'text-xs' : 'text-[10px]'} font-mono uppercase text-slate-400 truncate`}>SG Press</div>
            <div className={`${isTv ? 'text-sm' : 'text-xs'} font-mono font-bold tabular-nums text-cyan-300 truncate`}>
              {offline ? '--.-' : `${state.sgPressure.toFixed(1)} b`}
            </div>
          </div>
          <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px] min-w-0">
            <div className={`${isTv ? 'text-xs' : 'text-[10px]'} font-mono uppercase text-slate-400 truncate`}>SG Level</div>
            <div
              className={`${isTv ? 'text-sm' : 'text-xs'} font-mono font-bold tabular-nums truncate ${
                offline
                  ? 'text-slate-600'
                  : state.sgLevel < 30
                  ? 'text-rose-400'
                  : state.sgLevel < 45
                  ? 'text-amber-300'
                  : 'text-emerald-300'
              }`}
            >
              {offline ? '--.-' : `${state.sgLevel.toFixed(1)}%`}
            </div>
          </div>
          <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px] min-w-0">
            <div className={`${isTv ? 'text-xs' : 'text-[10px]'} font-mono uppercase text-slate-400 truncate`}>Turbine RPM</div>
            <div className={`${isTv ? 'text-sm' : 'text-xs'} font-mono font-bold tabular-nums text-emerald-300 truncate`}>
              {offline ? '----' : state.turbineRpm.toFixed(0)}
            </div>
          </div>
          <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px] min-w-0">
            <div className={`${isTv ? 'text-xs' : 'text-[10px]'} font-mono uppercase text-slate-400 truncate`}>Xenon-135</div>
            <div className={`${isTv ? 'text-sm' : 'text-xs'} font-mono font-bold tabular-nums text-amber-200 truncate`}>
              {offline ? '--.-' : `${state.xenonLevel.toFixed(1)}%`}
            </div>
          </div>
          <button
            type="button"
            disabled={offline}
            onClick={handleQuickRefuelClick}
            title="Click to refuel core or view refueling conditions"
            className={`text-left border px-2 py-1.5 rounded-[2px] min-w-0 transition-colors cursor-pointer disabled:cursor-default ${
              fuelCritical
                ? 'bg-rose-950/45 border-rose-500/90 hover:border-rose-300'
                : fuelWarn
                ? 'bg-amber-950/35 border-amber-500/80 hover:border-amber-300'
                : 'bg-[#080C12] border-slate-800 hover:border-cyan-500/60'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className={`${isTv ? 'text-xs' : 'text-[10px]'} font-mono uppercase text-slate-400 truncate`}>
                Core Fuel
              </span>
              {showRefuelButton && (
                <span className="text-[9px] font-mono font-bold text-amber-300 uppercase shrink-0">
                  REFUEL
                </span>
              )}
            </div>
            <div className={`${isTv ? 'text-sm' : 'text-xs'} font-mono font-bold tabular-nums truncate ${fuelColorClass}`}>
              {offline ? '--.-' : `${state.coreFuel.toFixed(1)}%`}
            </div>
            {!offline && (
              <div className="mt-1 h-1 w-full bg-slate-900 rounded-[1px] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    fuelCritical
                      ? 'bg-rose-500'
                      : fuelWarn
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, state.coreFuel))}%` }}
                />
              </div>
            )}
          </button>
        </div>
      )}
    </section>
  );
};

