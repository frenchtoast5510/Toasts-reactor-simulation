import React from 'react';
import { FaultState, ReactorState } from '../simulation/pwrPhysics';

interface ReactorLoopSchematicProps {
  state: ReactorState;
  faults: FaultState;
  flowPhase: number;
  steamPhase: number;
  turbineAngle: number;
  blowoutProgress: number;
  onOpenRefuel?: () => void;
}

export const ReactorLoopSchematic: React.FC<ReactorLoopSchematicProps> = ({
  state,
  faults,
  flowPhase,
  steamPhase,
  turbineAngle,
  blowoutProgress,
  onOpenRefuel,
}) => {
  if (state.coreFailed) {
    return (
      <div className="bg-[#040608] border border-rose-950/80 rounded-[2px] p-2.5 flex flex-col items-center justify-center h-full min-h-0 text-center">
        <div className="text-xs font-mono font-bold tracking-widest uppercase text-rose-500">
          INSTRUMENT FAULT / SIGNAL LOST
        </div>
        <div className="mt-1 text-[10px] font-mono text-slate-400">
          {state.failureKind === 'blowout'
            ? 'PRIMARY VESSEL & CONTAINMENT RUPTURED'
            : 'CORE CLADDING MELT · CONTAINMENT BREACHED'}
        </div>
      </div>
    );
  }

  const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
  const fastPulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.026);
  const glowOpacity = Math.min(0.95, Math.max(0.08, state.thermalPower / 135));
  const coreColor =
    state.coreOutletTemp > 345
      ? '#ef4444'
      : state.coreOutletTemp > 320
      ? '#f59e0b'
      : '#06b6d4';

  const rodOffsetY = (state.rodInsertion / 100) * 52;

  const hotLegColor =
    state.coreOutletTemp > 345
      ? '#ef4444'
      : state.coreOutletTemp > 315
      ? '#f97316'
      : '#38bdf8';

  const coldLegColor = state.coreInletTemp > 305 ? '#f59e0b' : '#0ea5e9';
  const steamColor = faults.steamLineLeak
    ? '#ef4444'
    : state.steamFlowPct > 15
    ? '#cbd5e1'
    : '#475569';

  const rcpWobbleX = faults.pumpCavitation ? Math.sin(performance.now() * 0.065) * 2.2 : 0;
  const rcpWobbleY = faults.pumpCavitation ? Math.cos(performance.now() * 0.075) * 2.0 : 0;

  const jetShift = (steamPhase * 2.2) % 14;
  const stage2 = blowoutProgress >= 0.6;

  return (
    <div
      title="Live TWR-1 primary and secondary loop flow, active fault overlays, and pressure rupture telemetry"
      className={`bg-[#070A0F] border rounded-[2px] p-2.5 crt-grid flex flex-col justify-between h-full min-h-0 ${
        blowoutProgress > 0.25 ? 'border-rose-600/80' : 'border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 mb-1">
        <span className="font-semibold text-slate-200">TWR-1 CORE &amp; LOOP SCHEMATIC</span>
        <span className="tabular-nums text-cyan-300 font-semibold">
          FLOW {state.effectiveFlowPct.toFixed(0)}%
        </span>
      </div>

      <svg
        viewBox="0 0 368 224"
        className="w-full h-auto max-h-[228px]"
        role="img"
        aria-label="Interactive TWR-1 reactor core, primary coolant loop, steam generator, turbine, and live fault schematic"
      >
        <defs>
          <radialGradient id="twrCoreGlow" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor={coreColor} stopOpacity={glowOpacity} />
            <stop offset="100%" stopColor="#070a0f" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="steamRuptureCloud" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.88" />
            <stop offset="60%" stopColor="#cbd5e1" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity="0" />
          </radialGradient>
        </defs>

        <path
          d="M 104 108 L 196 108 L 196 96"
          fill="none"
          stroke="#1e293b"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <path
          d="M 104 108 L 196 108 L 196 96"
          fill="none"
          stroke={hotLegColor}
          strokeWidth="3.5"
          strokeDasharray="9 7"
          strokeDashoffset={-flowPhase}
          strokeLinejoin="round"
        />

        <path
          d="M 196 148 L 196 184 L 72 184 L 72 158"
          fill="none"
          stroke="#1e293b"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <path
          d="M 196 148 L 196 184 L 72 184 L 72 158"
          fill="none"
          stroke={coldLegColor}
          strokeWidth="3.5"
          strokeDasharray="9 7"
          strokeDashoffset={-flowPhase}
          strokeLinejoin="round"
        />

        <path d="M 140 108 L 140 80" fill="none" stroke="#334155" strokeWidth="5" />
        <rect
          x="126"
          y="28"
          width="28"
          height="54"
          rx="8"
          fill="#0d131c"
          stroke={faults.pressurizerFault || blowoutProgress > 0.1 ? '#ef4444' : '#475569'}
          strokeWidth="1.8"
        />
        <rect
          x="128"
          y={30 + (1 - state.pressurizerLevel / 100) * 48}
          width="24"
          height={(state.pressurizerLevel / 100) * 48}
          rx="2"
          fill="#0284c7"
          fillOpacity="0.65"
        />

        {faults.pressurizerFault && (
          <g opacity={0.45 + 0.55 * fastPulse}>
            <line x1="131" y1="36" x2="149" y2="54" stroke="#ef4444" strokeWidth="2.4" />
            <line x1="149" y1="36" x2="131" y2="54" stroke="#ef4444" strokeWidth="2.4" />
            <polyline
              points="135,58 142,62 137,67 145,73"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.8"
            />
            <rect x="111" y="2" width="58" height="12" rx="1.5" fill="#7f1d1d" stroke="#ef4444" strokeWidth="0.8" />
            <text x="140" y="10.5" textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#fecaca" fontFamily="IBM Plex Mono, monospace">
              PZR FAULT
            </text>
          </g>
        )}

        <text x="140" y="22" textAnchor="middle" fontSize="9.5" fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
          PZR {state.pressurizerLevel.toFixed(0)}%
        </text>

        <rect
          x="172"
          y="36"
          width="48"
          height="116"
          rx="10"
          fill="#0d131c"
          stroke={faults.steamLineLeak ? '#f59e0b' : '#475569'}
          strokeWidth="1.8"
        />
        <rect
          x="174"
          y={40 + (1 - state.sgLevel / 100) * 108}
          width="44"
          height={(state.sgLevel / 100) * 108}
          rx="4"
          fill="#0ea5e9"
          fillOpacity="0.22"
        />
        <path
          d="M 186 146 L 186 76 A 10 10 0 0 1 206 76 L 206 146"
          fill="none"
          stroke={faults.steamLineLeak ? '#fbbf24' : '#64748b'}
          strokeWidth="2.8"
        />

        {faults.steamLineLeak && (
          <g>
            <circle
              cx="196"
              cy="76"
              r={7 + pulse * 5}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="1.8"
              opacity={0.9 - pulse * 0.55}
            />
            {[0, 1, 2, 3].map((idx) => {
              const dropOffset = ((steamPhase * 4 + idx * 14) % 46);
              return (
                <circle
                  key={idx}
                  cx={187 + (idx % 3) * 8}
                  cy={102 - dropOffset}
                  r="2.2"
                  fill={idx % 2 === 0 ? '#fbbf24' : '#22d3ee'}
                  opacity={0.85}
                />
              );
            })}
            <rect x="164" y="156" width="64" height="12" rx="1.5" fill="#78350f" stroke="#f59e0b" strokeWidth="0.8" />
            <text x="196" y="164.5" textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#fde68a" fontFamily="IBM Plex Mono, monospace">
              SG TUBE LEAK
            </text>
          </g>
        )}

        <path
          d="M 196 36 L 196 18 L 296 18 L 296 64"
          fill="none"
          stroke="#1e293b"
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path
          d="M 196 36 L 196 18 L 296 18 L 296 64"
          fill="none"
          stroke={steamColor}
          strokeWidth="3"
          strokeDasharray="8 6"
          strokeDashoffset={-steamPhase}
          strokeLinejoin="round"
        />

        <path
          d="M 296 112 L 296 154 L 220 154 L 220 128"
          fill="none"
          stroke={faults.condenserVacuumDegradation ? '#7f1d1d' : '#1e293b'}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d="M 296 112 L 296 154 L 220 154 L 220 128"
          fill="none"
          stroke={faults.condenserVacuumDegradation ? '#f59e0b' : '#0284c7'}
          strokeOpacity={faults.condenserVacuumDegradation ? 0.9 : 0.65}
          strokeWidth="2.2"
          strokeDasharray={faults.condenserVacuumDegradation ? '4 8' : '6 6'}
          strokeDashoffset={faults.condenserVacuumDegradation ? 0 : -steamPhase * 0.7}
          strokeLinejoin="round"
        />

        <polygon
          points="266,70 326,60 326,116 266,106"
          fill="#0d131c"
          stroke="#64748b"
          strokeWidth="1.8"
        />
        <g transform={`translate(296, 88) rotate(${turbineAngle})`}>
          <circle cx="0" cy="0" r="14" fill="none" stroke="#334155" strokeWidth="1.5" />
          <line x1="-12" y1="0" x2="12" y2="0" stroke="#38bdf8" strokeWidth="2.2" />
          <line x1="0" y1="-12" x2="0" y2="12" stroke="#38bdf8" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="3.5" fill="#e2e8f0" />
        </g>

        <line
          x1="326"
          y1="88"
          x2="342"
          y2="88"
          stroke={faults.gridLoadRejection ? '#ef4444' : '#10b981'}
          strokeWidth="2.5"
        />
        {faults.gridLoadRejection ? (
          <g>
            <line x1="342" y1="88" x2="352" y2="78" stroke="#ef4444" strokeWidth="2.5" />
            <line x1="354" y1="88" x2="364" y2="88" stroke="#64748b" strokeWidth="2.5" />
            <polyline
              points="344,76 349,82 345,86 353,92"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.6"
              opacity={0.35 + 0.65 * fastPulse}
            />
            <text x="344" y="68" textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#fca5a5" fontFamily="IBM Plex Mono, monospace">
              GRID TRIP
            </text>
          </g>
        ) : (
          <g>
            <line x1="342" y1="88" x2="362" y2="88" stroke="#10b981" strokeWidth="2.5" />
            <circle cx="362" cy="88" r="3" fill="#34d399" />
          </g>
        )}

        <rect
          x="274"
          y="149"
          width="44"
          height="22"
          rx="3"
          fill={faults.condenserVacuumDegradation ? '#2a0f12' : '#0d131c'}
          stroke={faults.condenserVacuumDegradation ? '#ef4444' : '#475569'}
          strokeWidth={faults.condenserVacuumDegradation ? 2.2 : 1.5}
        />
        <text x="296" y="163" textAnchor="middle" fontSize="9" fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
          COND
        </text>
        {faults.condenserVacuumDegradation && (
          <g opacity={0.45 + 0.55 * fastPulse}>
            <polyline points="248,150 254,154 248,158" fill="none" stroke="#ef4444" strokeWidth="2" />
            <polyline points="260,150 266,154 260,158" fill="none" stroke="#ef4444" strokeWidth="2" />
            <rect x="267" y="176" width="58" height="12" rx="1.5" fill="#7f1d1d" stroke="#ef4444" strokeWidth="0.8" />
            <text x="296" y="184.5" textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#fecaca" fontFamily="IBM Plex Mono, monospace">
              COND DEG
            </text>
          </g>
        )}

        <g transform={`translate(${rcpWobbleX}, ${rcpWobbleY})`}>
          {faults.pumpCavitation && (
            <circle
              cx="134"
              cy="184"
              r={16 + pulse * 4}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="1.6"
              opacity={0.95 - pulse * 0.5}
            />
          )}
          <circle
            cx="134"
            cy="184"
            r="14"
            fill="#0d131c"
            stroke={
              faults.pumpTrip || state.pumpSpeed < 15
                ? '#ef4444'
                : faults.pumpCavitation
                ? '#f59e0b'
                : '#38bdf8'
            }
            strokeWidth="2"
          />
          {faults.pumpCavitation && (
            <g>
              <circle cx={116 - (flowPhase % 8)} cy={180 + fastPulse * 5} r="2.2" fill="#fde68a" opacity="0.8" />
              <circle cx={151 + (flowPhase % 6)} cy={187 - fastPulse * 4} r="2" fill="#fde68a" opacity="0.8" />
              <text x="134" y="220" textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#fbbf24" fontFamily="IBM Plex Mono, monospace">
                CAVITATION
              </text>
            </g>
          )}
          <text x="134" y="187" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#f1f5f9" fontFamily="IBM Plex Mono, monospace">
            RCP
          </text>
        </g>
        <text x="134" y="209" textAnchor="middle" fontSize="9.5" fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
          {state.effectiveFlowPct.toFixed(0)}%
        </text>

        <rect
          x="36"
          y="46"
          width="72"
          height="116"
          rx="18"
          fill="#0d131c"
          stroke={blowoutProgress > 0.15 ? '#ef4444' : '#64748b'}
          strokeWidth="2.2"
        />
        <ellipse cx="72" cy="122" rx="26" ry="28" fill="url(#twrCoreGlow)" />

        {[50, 61, 72, 83, 94].map((xPos) => (
          <rect
            key={xPos}
            x={xPos - 2}
            y="98"
            width="4"
            height="48"
            fill="#334155"
            stroke="#475569"
            strokeWidth="0.7"
          />
        ))}

        <rect x="58" y="28" width="28" height="18" fill="#1e293b" stroke={faults.controlRodStuck ? '#ef4444' : '#475569'} strokeWidth="1.5" />
        <g transform={`translate(0, ${rodOffsetY})`}>
          <rect x="48" y="38" width="48" height="4" fill="#94a3b8" />
          {[54, 66, 78, 90].map((rx) => (
            <rect
              key={rx}
              x={rx - 1.5}
              y="42"
              width="3"
              height="48"
              fill={state.scramActive ? '#ef4444' : faults.controlRodStuck ? '#f59e0b' : '#e2e8f0'}
            />
          ))}
        </g>

        {faults.controlRodStuck && (
          <g opacity={0.45 + 0.55 * fastPulse}>
            <rect x="53" y="26" width="5" height="22" fill="#ef4444" />
            <rect x="86" y="26" width="5" height="22" fill="#ef4444" />
            <rect x="65" y="31" width="14" height="10" rx="1.5" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1" />
            <circle cx="72" cy="36" r="2" fill="#fef08a" />
            <rect x="4" y="26" width="52" height="12" rx="1.5" fill="#7f1d1d" stroke="#ef4444" strokeWidth="0.8" />
            <text x="30" y="34.5" textAnchor="middle" fontSize="7.2" fontWeight="bold" fill="#fecaca" fontFamily="IBM Plex Mono, monospace">
              CRD JAMMED
            </text>
          </g>
        )}

        {blowoutProgress > 0.05 && (
          <g>
            <polyline
              points="154,42 146,48 152,54 142,61"
              fill="none"
              stroke="#fb923c"
              strokeWidth="2.2"
              opacity={0.7 + 0.3 * fastPulse}
            />
            <line
              x1="154"
              y1="45"
              x2={174 + blowoutProgress * 18}
              y2={30 - blowoutProgress * 12}
              stroke="#f8fafc"
              strokeWidth={2.5 + blowoutProgress * 4}
              strokeDasharray="6 4"
              strokeDashoffset={-jetShift}
              opacity={0.55 + blowoutProgress * 0.4}
            />

            <polyline
              points="36,78 46,84 40,91 52,96"
              fill="none"
              stroke="#ef4444"
              strokeWidth="2.4"
              opacity={0.75 + 0.25 * fastPulse}
            />
            <line
              x1="36"
              y1="82"
              x2={12 - blowoutProgress * 10}
              y2={68 - blowoutProgress * 14}
              stroke="#e2e8f0"
              strokeWidth={2.8 + blowoutProgress * 4.5}
              strokeDasharray="7 4"
              strokeDashoffset={-jetShift}
              opacity={0.6 + blowoutProgress * 0.4}
            />

            <polyline
              points="232,14 239,20 245,14 252,22"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="2.4"
              opacity={0.75 + 0.25 * fastPulse}
            />
            <line
              x1="242"
              y1="16"
              x2={252 + blowoutProgress * 10}
              y2={2}
              stroke="#ffffff"
              strokeWidth={3 + blowoutProgress * 5}
              strokeDasharray="6 3"
              strokeDashoffset={-jetShift}
              opacity={0.65 + blowoutProgress * 0.35}
            />

            {stage2 && (
              <g>
                <polyline
                  points="146,104 155,112 162,102 170,113"
                  fill="none"
                  stroke="#fef08a"
                  strokeWidth="3"
                />
                <circle
                  cx="158"
                  cy="108"
                  r={18 + fastPulse * 14}
                  fill="url(#steamRuptureCloud)"
                />
                <circle
                  cx="96"
                  cy="92"
                  r={22 + pulse * 18}
                  fill="url(#steamRuptureCloud)"
                />
              </g>
            )}
          </g>
        )}

        <text x="72" y="20" textAnchor="middle" fontSize="9.5" fill="#f1f5f9" fontFamily="IBM Plex Mono, monospace">
          RODS {state.rodInsertion.toFixed(1)}%
        </text>
        <text x="152" y="99" textAnchor="middle" fontSize="9.5" fill={hotLegColor} fontFamily="IBM Plex Mono, monospace">
          {state.coreOutletTemp.toFixed(0)}°C
        </text>
        <text x="90" y="175" textAnchor="middle" fontSize="9.5" fill={coldLegColor} fontFamily="IBM Plex Mono, monospace">
          {state.coreInletTemp.toFixed(0)}°C
        </text>
        <text x="296" y="132" textAnchor="middle" fontSize="9.5" fill="#34d399" fontFamily="IBM Plex Mono, monospace">
          {state.turbineRpm.toFixed(0)} RPM
        </text>
        <text x="248" y="32" textAnchor="middle" fontSize="9.5" fill="#e2e8f0" fontFamily="IBM Plex Mono, monospace">
          STM {state.steamFlowPct.toFixed(0)}%
        </text>
      </svg>

      <div className="grid grid-cols-5 gap-1 pt-1.5 border-t border-slate-800/80 text-[11px] font-mono tabular-nums">
        <div>
          <span className="text-slate-400 block text-[10px]">ROD DEPTH</span>
          <span className="text-slate-100 font-semibold">{state.rodInsertion.toFixed(1)}%</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[10px]">COOLANT</span>
          <span className="text-sky-300 font-semibold">{state.effectiveFlowPct.toFixed(0)}%</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[10px]">STEAM</span>
          <span className="text-slate-100 font-semibold">{state.steamFlowPct.toFixed(0)}%</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[10px]">TURBINE</span>
          <span className="text-emerald-300 font-semibold">{state.turbineRpm.toFixed(0)}</span>
        </div>
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-slate-400 text-[10px] truncate">FUEL</span>
            {onOpenRefuel && state.coreFuel < 95 && (
              <button
                type="button"
                onClick={onOpenRefuel}
                className={`px-1 text-[9px] font-bold uppercase rounded-[1px] border cursor-pointer shrink-0 ${
                  state.coreFuel < 35
                    ? 'bg-amber-600/35 border-amber-400 text-amber-100'
                    : 'bg-[#121A24] border-slate-600 text-cyan-200 hover:border-cyan-400'
                }`}
              >
                REFUEL
              </button>
            )}
          </div>
          <span
            className={`font-semibold ${
              state.coreFuel < 15
                ? 'text-rose-400'
                : state.coreFuel < 35
                ? 'text-amber-300'
                : 'text-emerald-300'
            }`}
          >
            {state.coreFuel.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
};
