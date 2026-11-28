import React, { useState } from 'react';
import {
  FaultState,
  ReactorState,
  SCRAM_THRESHOLDS,
  TelemetryPoint,
} from '../simulation/pwrPhysics';
import { RadialGauge } from './RadialGauge';
import { ReactorLoopSchematic } from './ReactorLoopSchematic';

interface CenterTelemetryPanelProps {
  state: ReactorState;
  gridDemand: number;
  faults: FaultState;
  history: TelemetryPoint[];
  flowPhase: number;
  steamPhase: number;
  turbineAngle: number;
  tutorialStep: number | null;
}

export const CenterTelemetryPanel: React.FC<CenterTelemetryPanelProps> = ({
  state,
  gridDemand,
  faults,
  history,
  flowPhase,
  steamPhase,
  turbineAngle,
  tutorialStep,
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
  const padL = 36;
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

  const yPower = (p: number) =>
    padT + plotH - (Math.max(0, Math.min(150, p)) / 150) * plotH;
  const yTemp = (c: number) =>
    padT + plotH - ((Math.max(100, Math.min(380, c)) - 100) / 280) * plotH;
  const yPress = (b: number) =>
    padT + plotH - (Math.max(0, Math.min(200, b)) / 200) * plotH;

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

  return (
    <section
      aria-label="TWR-1 Live Telemetry, Loop Schematic, and Trend Graph"
      className={`border rounded-[2px] p-3 flex flex-col justify-between gap-2.5 h-full min-h-0 transition-colors ${
        offline
          ? 'bg-[#05070A] border-rose-950/80'
          : 'bg-[#0B1017] border-slate-800'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-1.5 shrink-0">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          TWR-1 Core Telemetry &amp; Primary-Secondary Schematic
        </h2>
        <div className="flex items-center gap-2.5 text-[10px] font-mono text-slate-400">
          <span>DECAY {offline ? '--.-' : `${state.decayHeat.toFixed(1)}%`}</span>
          <span aria-hidden="true">·</span>
          <span>FLUX {offline ? '--.-' : `${state.fissionPower.toFixed(1)}%`}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
        <RadialGauge
          label="Thermal Power"
          value={state.thermalPower}
          unit="%"
          min={0}
          max={150}
          safeMin={85}
          safeMax={105}
          warnThreshold={106}
          critThreshold={SCRAM_THRESHOLDS.THERMAL_POWER}
          hint="Green arc: 85-105%"
          tooltip="Reactor heat output. Green arc marks safe full-power zone (85-105%). Auto SCRAM trips above 118%."
          accentColor="cyan"
          offline={offline}
          highlighted={tutorialStep === 2}
        />
        <RadialGauge
          label="Core Outlet Temp"
          value={displayOutletTemp}
          unit="°C"
          min={100}
          max={380}
          safeMin={295}
          safeMax={330}
          warnThreshold={332}
          critThreshold={SCRAM_THRESHOLDS.CORE_OUTLET_TEMP}
          hint="Green arc: 295-330°C"
          tooltip="Water temperature exiting the reactor core. Keep in green arc (295-330°C). Melting occurs above 420°C."
          accentColor="amber"
          sensorWarning={faults.sensorDrift}
          offline={offline}
          highlighted={tutorialStep === 3}
        />
        <RadialGauge
          label="Primary Pressure"
          value={displayPressure}
          unit="bar"
          min={0}
          max={200}
          safeMin={145}
          safeMax={162}
          warnThreshold={165}
          critThreshold={SCRAM_THRESHOLDS.PRIMARY_PRESSURE}
          hint="Green arc: 145-162b"
          tooltip="Pressurized loop pressure prevents coolant boiling. Keep in green arc (145-162 bar). Rupture occurs above 215 bar."
          accentColor="sky"
          sensorWarning={faults.sensorDrift}
          offline={offline}
          highlighted={tutorialStep === 3}
        />
        <RadialGauge
          label="Electrical Output"
          value={state.electricalOutput}
          unit="MWe"
          min={0}
          max={1200}
          targetMarker={gridDemand}
          hint={`Grid Target: ${gridDemand} MWe`}
          tooltip="Generator electrical output in megawatts. Adjust Turbine Governor Valve to align needle with yellow Grid Target dot."
          decimals={0}
          accentColor="emerald"
          offline={offline}
          highlighted={tutorialStep === 4}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-2.5 flex-1 min-h-0">
        <div className="xl:col-span-5 min-h-0 flex flex-col">
          <ReactorLoopSchematic
            state={state}
            faults={faults}
            flowPhase={flowPhase}
            steamPhase={steamPhase}
            turbineAngle={turbineAngle}
          />
        </div>

        <div
          className={`xl:col-span-7 border rounded-[2px] p-2.5 flex flex-col justify-between min-h-0 ${
            offline
              ? 'bg-[#040608] border-rose-950/80'
              : 'bg-[#070A0F] border-slate-800 crt-grid'
          }`}
        >
          {offline ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <div className="text-xs font-mono font-bold tracking-widest uppercase text-rose-500">
                SIGNAL LOST · TELEMETRY OFFLINE
              </div>
              <div className="mt-1 text-[10px] font-mono text-slate-500">
                PRIMARY INSTRUMENT BUS UNPOWERED
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                <div>
                  <div className="text-[11px] font-semibold text-slate-200">
                    TWR-1 Rolling 120s Trend
                  </div>
                  <div className="text-[9px] font-mono text-slate-500">
                    Pwr 0-150% · Temp 100-380°C · Press 0-200b
                  </div>
                </div>

                <div className="flex items-center gap-1 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => toggleSeries('power')}
                    className={`px-1.5 py-0.5 border rounded-[2px] transition-opacity cursor-pointer ${
                      visibleSeries.power
                        ? 'border-cyan-500/60 bg-cyan-950/40 text-cyan-300'
                        : 'border-slate-800 text-slate-500 opacity-60'
                    }`}
                  >
                    Pwr
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSeries('temp')}
                    className={`px-1.5 py-0.5 border rounded-[2px] transition-opacity cursor-pointer ${
                      visibleSeries.temp
                        ? 'border-amber-500/60 bg-amber-950/40 text-amber-300'
                        : 'border-slate-800 text-slate-500 opacity-60'
                    }`}
                  >
                    Temp
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSeries('pressure')}
                    className={`px-1.5 py-0.5 border rounded-[2px] transition-opacity cursor-pointer ${
                      visibleSeries.pressure
                        ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-300'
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
                          fontSize="8.5"
                          fill="#64748b"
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
                          fontSize="8.5"
                          fill="#64748b"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {offset === 0 ? 'NOW' : `${offset}s`}
                        </text>
                      </g>
                    );
                  })}

                  <line
                    x1={padL}
                    y1={yPower(SCRAM_THRESHOLDS.THERMAL_POWER)}
                    x2={width - padR}
                    y2={yPower(SCRAM_THRESHOLDS.THERMAL_POWER)}
                    stroke="rgba(239, 68, 68, 0.35)"
                    strokeDasharray="4 4"
                  />

                  {powerPath && (
                    <path
                      d={powerPath}
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  )}
                  {tempPath && (
                    <path
                      d={tempPath}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  )}
                  {pressPath && (
                    <path
                      d={pressPath}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="1.8"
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
                        stroke="#94a3b8"
                        strokeWidth="1"
                        strokeDasharray="2 2"
                      />
                      {visibleSeries.power && (
                        <circle
                          cx={xForTime(hoveredPoint.t)}
                          cy={yPower(hoveredPoint.power)}
                          r="3"
                          fill="#22d3ee"
                        />
                      )}
                      {visibleSeries.temp && (
                        <circle
                          cx={xForTime(hoveredPoint.t)}
                          cy={yTemp(hoveredPoint.outletTemp)}
                          r="3"
                          fill="#f59e0b"
                        />
                      )}
                      {visibleSeries.pressure && (
                        <circle
                          cx={xForTime(hoveredPoint.t)}
                          cy={yPress(hoveredPoint.pressure)}
                          r="3"
                          fill="#10b981"
                        />
                      )}
                    </g>
                  )}
                </svg>

                <div className="mt-1 px-2 py-1 bg-[#0D131C] border border-slate-800 rounded-[2px] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                  {hoveredPoint ? (
                    <>
                      <span className="text-slate-400">T+{hoveredPoint.t.toFixed(1)}s</span>
                      <span className="text-cyan-300">Pwr {hoveredPoint.power.toFixed(1)}%</span>
                      <span className="text-amber-300">Temp {hoveredPoint.outletTemp.toFixed(1)}°C</span>
                      <span className="text-emerald-300">Press {hoveredPoint.pressure.toFixed(1)}b</span>
                    </>
                  ) : (
                    <span className="text-slate-500">
                      Hover trace for point-in-time TWR-1 telemetry readout
                    </span>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 shrink-0">
        <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px]">
          <div className="text-[9px] font-mono uppercase text-slate-500">Core Inlet</div>
          <div className="text-xs font-mono font-semibold tabular-nums text-sky-300">
            {offline ? '--.-' : `${state.coreInletTemp.toFixed(1)}°C`}
          </div>
        </div>
        <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px]">
          <div className="text-[9px] font-mono uppercase text-slate-500">Core ΔT</div>
          <div className="text-xs font-mono font-semibold tabular-nums text-slate-200">
            {offline ? '--.-' : `${(state.coreOutletTemp - state.coreInletTemp).toFixed(1)}°C`}
          </div>
        </div>
        <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px]">
          <div className="text-[9px] font-mono uppercase text-slate-500">SG Press</div>
          <div className="text-xs font-mono font-semibold tabular-nums text-cyan-300">
            {offline ? '--.-' : `${state.sgPressure.toFixed(1)} b`}
          </div>
        </div>
        <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px]">
          <div className="text-[9px] font-mono uppercase text-slate-500">SG Level</div>
          <div
            className={`text-xs font-mono font-semibold tabular-nums ${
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
        <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px]">
          <div className="text-[9px] font-mono uppercase text-slate-500">Turbine RPM</div>
          <div className="text-xs font-mono font-semibold tabular-nums text-emerald-300">
            {offline ? '----' : state.turbineRpm.toFixed(0)}
          </div>
        </div>
        <div className="bg-[#080C12] border border-slate-800 px-2 py-1.5 rounded-[2px]">
          <div className="text-[9px] font-mono uppercase text-slate-500">Xenon-135</div>
          <div className="text-xs font-mono font-semibold tabular-nums text-amber-200">
            {offline ? '--.-' : `${state.xenonLevel.toFixed(1)}%`}
          </div>
        </div>
      </div>
    </section>
  );
};
