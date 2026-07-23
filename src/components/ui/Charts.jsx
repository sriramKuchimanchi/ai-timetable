import { classNames } from '@/lib/utils';

/**
 * Lightweight SVG charts — no external charting dependency needed.
 */

export function BarChart({ data = [], height = 200, color = '#0284c7' }) {
  if (!data.length) return <div className="text-sm text-slate-400 py-8 text-center">No data</div>;
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="space-y-3" style={{ minHeight: height }}>
      {data.map((d) => (
        <div key={d.label} className="flex items-center gap-3">
          <div className="w-28 shrink-0 text-xs text-slate-500 truncate" title={d.label}>
            {d.label}
          </div>
          <div className="flex-1 bg-slate-100 rounded-full h-6 overflow-hidden relative">
            <div
              className="h-full rounded-full transition-all duration-500 flex items-center justify-end px-2"
              style={{ width: `${(d.value / max) * 100}%`, backgroundColor: color }}
            >
              <span className="text-xs font-semibold text-white">
                {d.value}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({ data = [], size = 160, thickness = 24, centerLabel, centerValue }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const radius = (size - thickness) / 2;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  const palette = ['#0284c7', '#10b981', '#f59e0b', '#e11d48', '#8b5cf6', '#64748b'];

  return (
    <div className="flex items-center gap-6 flex-wrap">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1f5f9" strokeWidth={thickness} />
          {total > 0 &&
            data.map((d, i) => {
              const len = (d.value / total) * circ;
              const dash = `${len} ${circ - len}`;
              const el = (
                <circle
                  key={d.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={palette[i % palette.length]}
                  strokeWidth={thickness}
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && <span className="text-2xl font-bold text-slate-900">{centerValue}</span>}
          {centerLabel && <span className="text-xs text-slate-500">{centerLabel}</span>}
        </div>
      </div>
      <div className="space-y-2">
        {data.map((d, i) => (
          <div key={d.label} className="flex items-center gap-2 text-sm">
            <span
              className="inline-block h-3 w-3 rounded-full"
              style={{ backgroundColor: palette[i % palette.length] }}
            />
            <span className="text-slate-600">{d.label}</span>
            <span className="font-medium text-slate-900">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LineChart({ data = [], height = 180, color = '#0284c7' }) {
  if (!data.length) return <div className="text-sm text-slate-400 py-8 text-center">No data</div>;
  const width = 400;
  const max = Math.max(...data.map((d) => d.value), 1);
  const min = Math.min(...data.map((d) => d.value), 0);
  const range = max - min || 1;
  const step = width / Math.max(data.length - 1, 1);
  const points = data
    .map((d, i) => `${i * step},${height - ((d.value - min) / range) * (height - 20) - 10}`)
    .join(' ');
  const areaPoints = `0,${height} ${points} ${width},${height}`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="none" style={{ height }}>
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.2" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={areaPoints} fill="url(#lineGrad)" />
        <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <circle key={i} cx={i * step} cy={height - ((d.value - min) / range) * (height - 20) - 10} r="3" fill={color} />
        ))}
      </svg>
      <div className="flex justify-between mt-2 text-xs text-slate-400">
        {data.map((d, i) => (
          <span key={i} className={classNames(i === 0 && 'text-left', i === data.length - 1 && 'text-right')}>
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
