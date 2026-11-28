import React from 'react';
import { FaultState, ReactorState } from '../simulation/pwrPhysics';

interface ReactorLoopSchematicProps {
  state: ReactorState;
  faults: FaultState;
  flowPhase: number;
  steamPhase: number;
  turbineAngle: number;
}

export const ReactorLoopSchematic: React.FC<ReactorLoopSchematicProps> = ({
  state,
  faults,
  flowPhase,
  steamPhase,
  turbineAngle,
}) => {
  if (state.coreFailed) {
    return (
      <div className="bg-[#040608] border border-rose-950/80 rounded-[2px] p-2.5 flex flex-col items-center justify-center h-full min-h-0 text-center">
        <div className="text-xs font-mono font-bold tracking-widest uppercase text-rose-500">
          VESSEL TELEMETRY OFFLINE
        </div>
        <div className="mt-1 text-[10px] font-mono text-slate-500">
          CONTAINMENT BREACH · NO SIGNAL
        </div>
      </div>
    );
  }

  const glowOpacity = Math.min(0.95, Math.max(0.08, state.thermalPower / 125));
  const coreColor =
    state.coreOutletTemp > 335
      ? '#ef4444'
      : state.coreOutletTemp > 315
      ? '#f59e0b'
      : '#06b6d4';

  const rodOffsetY = (state.rodInsertion / 100) * 52;

  const hotLegColor =
    state.coreOutletTemp > 335
      ? '#ef4444'
      : state.coreOutletTemp > 310
      ? '#f97316'
      : '#38bdf8';

  const coldLegColor = state.coreInletTemp > 305 ? '#f59e0b' : '#0ea5e9';
  const steamColor = faults.steamLineLeak
    ? '#ef4444'
    : state.steamFlowPct > 15
    ? '#cbd5e1'
    : '#475569';

  return (
    <div
      title="Live TWR-1 primary and secondary loop flow, rod depth, and turbine RPM"
      className="bg-[#070A0F] border border-slate-800 rounded-[2px] p-2.5 crt-grid flex flex-col justify-between h-full min-h-0"
    >
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 mb-1">
        <span className="font-semibold text-slate-200">TWR-1 CORE &amp; LOOP SCHEMATIC</span>
        <span className="tabular-nums text-cyan-300 font-semibold">
          FLOW {state.pumpSpeed.toFixed(0)}%
        </span>
      </div>

      <svg
        viewBox="0 0 360 220"
        className="w-full h-auto max-h-[225px]"
        role="img"
        aria-label="Interactive TWR-1 reactor core, primary coolant loop, steam generator, and turbine schematic"
      >
        <defs>
          <radialGradient id="twrCoreGlow" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor={coreColor} stopOpacity={glowOpacity} />
            <stop offset="100%" stopColor="#070a0f" stopOpacity="0" />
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
          stroke="#475569"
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
        <text x="140" y="20" textAnchor="middle" fontSize="9.5" fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
          PZR {state.pressurizerLevel.toFixed(0)}%
        </text>

        <rect
          x="172"
          y="36"
          width="48"
          height="116"
          rx="10"
          fill="#0d131c"
          stroke="#475569"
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
          stroke="#64748b"
          strokeWidth="2.8"
        />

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
          stroke="#1e293b"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d="M 296 112 L 296 154 L 220 154 L 220 128"
          fill="none"
          stroke="#0284c7"
          strokeOpacity="0.65"
          strokeWidth="2.2"
          strokeDasharray="6 6"
          strokeDashoffset={-steamPhase * 0.7}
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

        <rect
          x="274"
          y="149"
          width="44"
          height="22"
          rx="3"
          fill="#0d131c"
          stroke="#475569"
          strokeWidth="1.5"
        />
        <text x="296" y="163" textAnchor="middle" fontSize="9" fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
          COND
        </text>

        {faults.steamLineLeak && (
          <text x="246" y="12" fontSize="9" fontWeight="bold" fill="#f87171" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
            STEAM LEAK
          </text>
        )}

        <circle
          cx="134"
          cy="184"
          r="14"
          fill="#0d131c"
          stroke={faults.pumpTrip || state.pumpSpeed < 15 ? '#ef4444' : '#38bdf8'}
          strokeWidth="2"
        />
        <text x="134" y="187" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#f1f5f9" fontFamily="IBM Plex Mono, monospace">
          RCP
        </text>
        <text x="134" y="210" textAnchor="middle" fontSize="9.5" fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
          {state.pumpSpeed.toFixed(0)}%
        </text>

        <rect
          x="36"
          y="46"
          width="72"
          height="116"
          rx="18"
          fill="#0d131c"
          stroke="#64748b"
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

        <rect x="58" y="28" width="28" height="18" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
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

      <div className="grid grid-cols-4 gap-1.5 pt-1.5 border-t border-slate-800/80 text-[11px] font-mono tabular-nums">
        <div>
          <span className="text-slate-400 block text-[10px]">ROD DEPTH</span>
          <span className="text-slate-100 font-semibold">{state.rodInsertion.toFixed(2)}%</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[10px]">COOLANT</span>
          <span className="text-sky-300 font-semibold">{state.pumpSpeed.toFixed(1)}%</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[10px]">STEAM</span>
          <span className="text-slate-100 font-semibold">{state.steamFlowPct.toFixed(0)}%</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[10px]">TURBINE</span>
          <span className="text-emerald-300 font-semibold">{state.turbineRpm.toFixed(0)} RPM</span>
        </div>
      </div>
    </div>
  );
};
