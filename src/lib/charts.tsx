import { useMemo } from 'react';
import type { CellValue } from './types';

export interface Point {
  label?: string;
  value?: number;
  x?: number;
  y?: number;
  bucket: string;
  count: number;
}

const PALETTE = ['#0f766e', '#0e7490', '#b45309', '#be123c', '#4d7c0f', '#7c3aed', '#1d4ed8'];

interface BaseChartProps {
  width?: number;
  height?: number;
  title: string;
  subtitle?: string;
}

function ChartFrame({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

/** Frequency bars for categorical columns. */
export function BarChart({ data, title, subtitle }: { data: { label: string; count: number }[] } & BaseChartProps) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <ChartFrame title={title} subtitle={subtitle}>
      <div className="space-y-2">
        {data.slice(0, 10).map((d, i) => (
          <div key={d.label} className="flex items-center gap-3">
            <span className="w-28 shrink-0 truncate text-xs text-slate-600" title={d.label}>{d.label}</span>
            <div className="h-5 flex-1 overflow-hidden rounded bg-slate-100">
              <div
                className="flex h-full items-center justify-end rounded px-2 text-[10px] font-medium text-white transition-all duration-500"
                style={{ width: `${Math.max(8, (d.count / max) * 100)}%`, backgroundColor: PALETTE[i % PALETTE.length] }}
              >
                {d.count}
              </div>
            </div>
          </div>
        ))}
        {data.length === 0 && <p className="text-xs text-slate-400">No data</p>}
      </div>
    </ChartFrame>
  );
}

/** SVG histogram for numeric columns with outlier coloring. */
export function Histogram({ values, title, subtitle, bounds }: { values: CellValue[]; bounds?: { lo: number; hi: number } } & BaseChartProps) {
  const bins = useMemo(() => {
    const nums = values.filter((v): v is number => typeof v === 'number');
    if (!nums.length) return [];
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const binCount = Math.min(12, Math.max(4, Math.ceil(Math.sqrt(nums.length))));
    const w = (max - min) / binCount || 1;
    const b = Array.from({ length: binCount }, (_, i) => ({
      from: min + i * w,
      to: min + (i + 1) * w,
      count: 0,
    }));
    nums.forEach((n) => {
      const i = Math.min(binCount - 1, Math.floor((n - min) / w));
      b[i].count++;
    });
    return b;
  }, [values]);

  const max = Math.max(1, ...bins.map((b) => b.count));
  const isOutlier = (from: number) => bounds && (from < bounds.lo || from >= bounds.hi);

  return (
    <ChartFrame title={title} subtitle={subtitle}>
      {bins.length === 0 ? (
        <p className="text-xs text-slate-400">No numeric data</p>
      ) : (
        <div className="flex h-40 items-end gap-1">
          {bins.map((b, i) => (
            <div key={i} className="group relative flex-1">
              <div
                className="w-full rounded-t transition-all duration-500"
                style={{
                  height: `${(b.count / max) * 150}px`,
                  backgroundColor: isOutlier(b.from) ? '#be123c' : '#0f766e',
                  opacity: isOutlier(b.from) ? 0.85 : 1,
                }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-[10px] text-white group-hover:block">
                {b.from.toFixed(0)}–{b.to.toFixed(0)}: {b.count}
              </div>
            </div>
          ))}
        </div>
      )}
      {bins.length > 0 && (
        <div className="mt-1 flex justify-between text-[10px] text-slate-400">
          <span>{bins[0].from.toFixed(0)}</span>
          <span>{bins[bins.length - 1].to.toFixed(0)}</span>
        </div>
      )}
    </ChartFrame>
  );
}

/** SVG scatter plot of two numeric columns. */
export function Scatter({ points, xLabel, yLabel, title, subtitle }: { points: { x: number; y: number }[]; xLabel: string; yLabel: string } & BaseChartProps) {
  const W = 400;
  const H = 240;
  const pad = 30;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const xMin = Math.min(...xs, 0);
  const xMax = Math.max(...xs, 1);
  const yMin = Math.min(...ys, 0);
  const yMax = Math.max(...ys, 1);

  return (
    <ChartFrame title={title} subtitle={subtitle}>
      {points.length === 0 ? (
        <p className="text-xs text-slate-400">Not enough numeric columns</p>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <line key={f} x1={pad} x2={W - 5} y1={H - pad - f * (H - pad * 1.4)} y2={H - pad - f * (H - pad * 1.4)} stroke="#e2e8f0" strokeWidth="1" />
          ))}
          {points.map((p, i) => (
            <circle
              key={i}
              cx={pad + ((p.x - xMin) / (xMax - xMin || 1)) * (W - pad - 10)}
              cy={H - pad - ((p.y - yMin) / (yMax - yMin || 1)) * (H - pad * 1.4)}
              r="4"
              fill="#0e7490"
              opacity="0.65"
              className="transition-all duration-300 hover:opacity-100"
            />
          ))}
          <text x={W / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="#64748b">{xLabel}</text>
          <text x={10} y={14} fontSize="10" fill="#64748b">{yLabel}</text>
        </svg>
      )}
    </ChartFrame>
  );
}

/** Missing-values overview per column. */
export function MissingBar({ columns }: { columns: { name: string; missing: number; total: number }[] }) {
  const max = Math.max(1, ...columns.map((c) => c.missing));
  return (
    <div className="space-y-2">
      {columns.map((c) => {
        const pct = (c.missing / c.total) * 100;
        return (
          <div key={c.name} className="flex items-center gap-3">
            <span className="w-28 shrink-0 truncate text-xs text-slate-600">{c.name}</span>
            <div className="h-4 flex-1 overflow-hidden rounded bg-slate-100">
              <div
                className="h-full rounded bg-amber-500 transition-all duration-500"
                style={{ width: `${(c.missing / max) * 100}%` }}
              />
            </div>
            <span className="w-16 text-right text-[11px] text-slate-500">
              {c.missing} ({pct.toFixed(0)}%)
            </span>
          </div>
        );
      })}
      {columns.every((c) => c.missing === 0) && (
        <p className="text-xs text-emerald-600">No missing values — clean.</p>
      )}
    </div>
  );
}

/** Simple box plot for numeric columns. */
export function BoxPlot({ values, label }: { values: CellValue[]; label: string }) {
  const nums = values.filter((v): v is number => typeof v === 'number');
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const q = (p: number) => s[Math.floor(p * (s.length - 1))];
  const q1 = q(0.25);
  const med = q(0.5);
  const q3 = q(0.75);
  const iqr = q3 - q1;
  const lo = Math.min(...s.filter((v) => v >= q1 - 1.5 * iqr));
  const hi = Math.max(...s.filter((v) => v <= q3 + 1.5 * iqr));
  const min = s[0];
  const max = s[s.length - 1];
  const span = max - min || 1;
  const pos = (v: number) => ((v - min) / span) * 100;

  return (
    <div>
      <div className="mb-1 text-xs font-medium text-slate-600">{label}</div>
      <div className="relative h-12">
        <div className="absolute top-1/2 h-px w-full bg-slate-200" />
        <div className="absolute h-0.5 bg-slate-400" style={{ left: `${pos(lo)}%`, width: `${pos(hi) - pos(lo)}%`, top: '50%' }} />
        <div
          className="absolute h-7 rounded bg-teal-600/80 border-x-2 border-teal-800"
          style={{ left: `${pos(q1)}%`, width: `${Math.max(1, pos(q3) - pos(q1))}%`, top: '10px' }}
        />
        <div className="absolute h-7 w-0.5 bg-white" style={{ left: `${pos(med)}%`, top: '10px' }} />
        {[lo, hi].filter((v) => v < min || v > max || true).map((v, i) => (
          <div key={i} className="absolute h-2 w-2 rounded-full bg-rose-500" style={{ left: `calc(${pos(v)}% - 4px)`, top: '20px' }} />
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-slate-400">
        <span>{min.toFixed(1)}</span>
        <span>{max.toFixed(1)}</span>
      </div>
    </div>
  );
}
