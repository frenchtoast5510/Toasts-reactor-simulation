import React from 'react';
import { TrendDirection } from '../simulation/pwrPhysics';

interface RadialGaugeProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  safeMin?: number;
  safeMax?: number;
  warnThreshold?: number;
  lowWarnThreshold?: number;
  critThreshold?: number;
  targetMarker?: number;
  targetLabel?: string;
  bandMin?: number;
  bandMax?: number;
  statusBadge?: {
    text: string;
    tone: 'emerald' | 'amber' | 'rose';
  };
  hint?: string;
  tooltip?: string;
  decimals?: number;
  minLabel?: string;
  maxLabel?: string;
  displayValue?: string;
  displayUnit?: string;
  trend?: TrendDirection;
  flutterIntensity?: number;
  accentColor?: 'cyan' | 'emerald' | 'amber' | 'sky';
  sensorWarning?: boolean;
  offline?: boolean;
  highlighted?: boolean;
  tvScaled?: boolean;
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
  lowWarnThreshold,
  critThreshold,
  targetMarker,
  targetLabel,
  bandMin,
  bandMax,
  statusBadge,
  hint,
  tooltip,
  decimals = 1,
  minLabel,
  maxLabel,
  displayValue,
  displayUnit,
  trend,
  flutterIntensity = 0,
  accentColor = 'cyan',
  sensorWarning = false,
  offline = false,
  highlighted = false,
  tvScaled = false,
}) => {
  const clamped = Math.max(min, Math.min(max, value));
  const fraction = (clamped - min) / Math.max(1e-6, max - min);

  const startAngle = 150;
  const totalSweep = 240;
  const flutterDeg =
    !offline && flutterIntensity > 0.02
      ? Math.sin(performance.now() * 0.048) * flutterIntensity * 6.5
      : 0;
  const currentAngle = startAngle + fraction * totalSweep + flutterDeg;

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
  const isWarn =
    !offline &&
    !isCrit &&
    ((warnThreshold !== undefined && value > warnThreshold) ||
      (lowWarnThreshold !== undefined && value < lowWarnThreshold));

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
    ? 'text-slate-600'
    : isCrit
    ? 'text-rose-400'
    : isWarn
    ? 'text-amber-300'
    : 'text-white';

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

  const bandStartAngle =
    bandMin !== undefined
      ? startAngle +
        ((Math.max(min, Math.min(max, bandMin)) - min) / (max - min)) *
          totalSweep
      : null;
  const bandEndAngle =
    bandMax !== undefined
      ? startAngle +
        ((Math.max(min, Math.min(max, bandMax)) - min) / (max - min)) *
          totalSweep
      : null;

  const trendGlyph =
    trend === 'up' ? '▲' : trend === 'down' ? '▼' : '-';
  const trendColor =
    trend === 'up'
      ? 'text-amber-300'
      : trend === 'down'
      ? 'text-sky-300'
      : 'text-slate-400';

  return (
    <div
      title={tooltip}
      className={`border rounded-[2px] p-2.5 flex flex-col items-center justify-between transition-all min-w-0 ${
        offline
          ? 'bg-[#040608] border-slate-900'
          : highlighted
          ? 'bg-[#0C1520] border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.42)]'
          : 'bg-[#080C12] border-slate-800'
      }`}
    >
      <div className="w-full flex items-center justify-between gap-1 min-w-0">
        <span className={`${tvScaled ? 'text-xs' : 'text-[11px]'} font-semibold uppercase tracking-wider text-slate-200 truncate`}>
          {label}
        </span>
        {offline ? (
          <span className={`${tvScaled ? 'text-xs' : 'text-[10px]'} font-mono text-rose-500 shrink-0`}>OFFLINE</span>
        ) : sensorWarning ? (
          <span className={`${tvScaled ? 'text-xs' : 'text-[10px]'} font-mono text-amber-300 shrink-0`}>DRIFT</span>
        ) : statusBadge ? (
          <span
            className={`${tvScaled ? 'text-[11px]' : 'text-[9px]'} font-mono font-bold uppercase px-1.5 py-0.5 rounded-[2px] border shrink-0 ${
              statusBadge.tone === 'emerald'
                ? 'bg-emerald-950/70 border-emerald-500/80 text-emerald-200'
                : statusBadge.tone === 'rose'
                ? 'bg-rose-950/75 border-rose-500/80 text-rose-200'
                : 'bg-amber-950/75 border-amber-500/80 text-amber-200'
            }`}
          >
            {statusBadge.text}
          </span>
        ) : null}
      </div>

      <svg viewBox="0 0 128 92" className={`w-full ${tvScaled ? 'max-w-[168px]' : 'max-w-[132px]'} overflow-visible`} aria-hidden="true">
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
            stroke="rgba(16, 185, 129, 0.8)"
            strokeWidth="3.2"
          />
        )}

        {!offline &&
          bandStartAngle !== null &&
          bandEndAngle !== null &&
          bandEndAngle > bandStartAngle && (
            <path
              d={describeArc(bandStartAngle, bandEndAngle, radius + 1.5)}
              fill="none"
              stroke="rgba(251, 191, 36, 0.72)"
              strokeWidth="4.5"
            />
          )}

        {!offline && critStartAngle !== null && (
          <path
            d={describeArc(critStartAngle, startAngle + totalSweep, radius)}
            fill="none"
            stroke="rgba(239, 68, 68, 0.38)"
            strokeWidth="7"
          />
        )}

        {!offline && fraction > 0.004 && (
          <path
            d={describeArc(startAngle, Math.max(startAngle, currentAngle), radius)}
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
              stroke={offline ? '#1e293b' : '#64748b'}
              strokeWidth="1.5"
            />
          );
        })}

        {targetPos && (
          <circle
            cx={targetPos.x}
            cy={targetPos.y}
            r="3"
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
          stroke={offline ? '#334155' : '#f1f5f9'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle
          cx={cx}
          cy={cy}
          r="4"
          fill={offline ? '#0f172a' : '#334155'}
          stroke={offline ? '#1e293b' : '#cbd5e1'}
          strokeWidth="1.3"
        />

        <text x="16" y="88" fontSize="9" fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
          {minLabel ?? min}
        </text>
        <text x="112" y="88" fontSize="9" fill="#94a3b8" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
          {maxLabel ?? max}
        </text>
      </svg>

      <div className="text-center -mt-1 w-full">
        <div className={`${tvScaled ? 'text-2xl' : 'text-lg'} font-mono font-bold tabular-nums leading-none flex items-center justify-center gap-1 ${valueTextColor}`}>
          <span>{offline ? 'NO SIGNAL' : displayValue ?? value.toFixed(decimals)}</span>
          {!offline && (
            <span className={`${tvScaled ? 'text-sm' : 'text-xs'} font-medium text-slate-300`}>{displayUnit ?? unit}</span>
          )}
          {!offline && trend && (
            <span
              className={`${tvScaled ? 'text-sm' : 'text-xs'} font-mono ${trendColor}`}
              title={`Trend: ${trend}`}
            >
              {trendGlyph}
            </span>
          )}
        </div>
        <div className={`mt-1 ${tvScaled ? 'text-xs' : 'text-[10px]'} font-mono text-slate-300 truncate`}>
          {offline
            ? 'INSTRUMENT FAULT / SIGNAL LOST'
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
