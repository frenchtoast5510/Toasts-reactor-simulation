import React from 'react';

interface RadialGaugeProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  safeMin?: number;
  safeMax?: number;
  warnThreshold?: number;
  critThreshold?: number;
  targetMarker?: number;
  targetLabel?: string;
  hint?: string;
  tooltip?: string;
  decimals?: number;
  accentColor?: 'cyan' | 'emerald' | 'amber' | 'sky';
  sensorWarning?: boolean;
  offline?: boolean;
  highlighted?: boolean;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  label,
  value,
  unit,
  min,
  max,
  safeMin,
  safeMax,
  warnThreshold,
  critThreshold,
  targetMarker,
  targetLabel,
  hint,
  tooltip,
  decimals = 1,
  accentColor = 'cyan',
  sensorWarning = false,
  offline = false,
  highlighted = false,
}) => {
  const clamped = Math.max(min, Math.min(max, value));
  const fraction = (clamped - min) / (max - min);

  const startAngle = 150;
  const totalSweep = 240;
  const currentAngle = startAngle + fraction * totalSweep;

  const cx = 64;
  const cy = 56;
  const radius = 43;

  const polarToCartesian = (angleDeg: number, r: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const describeArc = (startDeg: number, endDeg: number, r: number) => {
    const start = polarToCartesian(startDeg, r);
    const end = polarToCartesian(endDeg, r);
    const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  };

  const isCrit = !offline && critThreshold !== undefined && value >= critThreshold;
  const isWarn = !offline && !isCrit && warnThreshold !== undefined && value >= warnThreshold;

  const activeStroke = isCrit
    ? '#ef4444'
    : isWarn
    ? '#f59e0b'
    : accentColor === 'emerald'
    ? '#10b981'
    : accentColor === 'sky'
    ? '#38bdf8'
    : accentColor === 'amber'
    ? '#f59e0b'
    : '#06b6d4';

  const valueTextColor = offline
    ? 'text-slate-700'
    : isCrit
    ? 'text-rose-400'
    : isWarn
    ? 'text-amber-300'
    : 'text-slate-100';

  const needleEnd = polarToCartesian(offline ? startAngle : currentAngle, radius - 5);
  const needleBase = polarToCartesian((offline ? startAngle : currentAngle) + 180, 9);

  const targetPos =
    !offline && targetMarker !== undefined
      ? polarToCartesian(
          startAngle +
            ((Math.max(min, Math.min(max, targetMarker)) - min) / (max - min)) *
              totalSweep,
          radius + 4
        )
      : null;

  const critStartAngle =
    critThreshold !== undefined
      ? startAngle +
        ((Math.max(min, Math.min(max, critThreshold)) - min) / (max - min)) *
          totalSweep
      : null;

  const safeStartAngle =
    safeMin !== undefined
      ? startAngle +
        ((Math.max(min, Math.min(max, safeMin)) - min) / (max - min)) *
          totalSweep
      : null;
  const safeEndAngle =
    safeMax !== undefined
      ? startAngle +
        ((Math.max(min, Math.min(max, safeMax)) - min) / (max - min)) *
          totalSweep
      : null;

  return (
    <div
      title={tooltip}
      className={`border rounded-[2px] p-2 flex flex-col items-center justify-between transition-all ${
        offline
          ? 'bg-[#040608] border-slate-900'
          : highlighted
          ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.42)]'
          : 'bg-[#080C12] border-slate-800'
      }`}
    >
      <div className="w-full flex items-center justify-between gap-1">
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 truncate">
          {label}
        </span>
        {offline ? (
          <span className="text-[9px] font-mono text-rose-500/80 shrink-0">OFFLINE</span>
        ) : (
          sensorWarning && (
            <span className="text-[9px] font-mono text-amber-400 shrink-0">DRIFT</span>
          )
        )}
      </div>

      <svg viewBox="0 0 128 92" className="w-full max-w-[130px] overflow-visible" aria-hidden="true">
        <path
          d={describeArc(startAngle, startAngle + totalSweep, radius)}
          fill="none"
          stroke={offline ? '#0f172a' : '#1e293b'}
          strokeWidth="7"
          strokeLinecap="butt"
        />

        {!offline && safeStartAngle !== null && safeEndAngle !== null && (
          <path
            d={describeArc(safeStartAngle, safeEndAngle, radius + 6)}
            fill="none"
            stroke="rgba(16, 185, 129, 0.72)"
            strokeWidth="3"
          />
        )}

        {!offline && critStartAngle !== null && (
          <path
            d={describeArc(critStartAngle, startAngle + totalSweep, radius)}
            fill="none"
            stroke="rgba(239, 68, 68, 0.35)"
            strokeWidth="7"
          />
        )}

        {!offline && fraction > 0.004 && (
          <path
            d={describeArc(startAngle, currentAngle, radius)}
            fill="none"
            stroke={activeStroke}
            strokeWidth="7"
            strokeLinecap="butt"
          />
        )}

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const ang = startAngle + t * totalSweep;
          const p1 = polarToCartesian(ang, radius - 7);
          const p2 = polarToCartesian(ang, radius - 3);
          return (
            <line
              key={t}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={offline ? '#1e293b' : '#475569'}
              strokeWidth="1.5"
            />
          );
        })}

        {targetPos && (
          <circle
            cx={targetPos.x}
            cy={targetPos.y}
            r="2.8"
            fill="#fbbf24"
            stroke="#070a0f"
            strokeWidth="1"
          />
        )}

        <line
          x1={needleBase.x}
          y1={needleBase.y}
          x2={needleEnd.x}
          y2={needleEnd.y}
          stroke={offline ? '#334155' : '#e2e8f0'}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle
          cx={cx}
          cy={cy}
          r="4"
          fill={offline ? '#0f172a' : '#334155'}
          stroke={offline ? '#1e293b' : '#94a3b8'}
          strokeWidth="1.3"
        />

        <text x="16" y="88" fontSize="8" fill="#475569" fontFamily="IBM Plex Mono, monospace">
          {min}
        </text>
        <text x="112" y="88" fontSize="8" fill="#475569" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
          {max}
        </text>
      </svg>

      <div className="text-center -mt-1">
        <div className={`text-base font-mono font-bold tabular-nums leading-none ${valueTextColor}`}>
          {offline ? 'NO SIGNAL' : value.toFixed(decimals)}
          {!offline && (
            <span className="text-[10px] font-normal text-slate-400 ml-1">{unit}</span>
          )}
        </div>
        <div className="mt-0.5 text-[9px] font-mono text-slate-500 truncate max-w-[140px]">
          {offline
            ? 'INSTRUMENT POWER LOST'
            : hint
            ? hint
            : critThreshold !== undefined
            ? `SCRAM ${critThreshold}${unit}`
            : targetLabel || 'NOMINAL'}
        </div>
      </div>
    </div>
  );
};
