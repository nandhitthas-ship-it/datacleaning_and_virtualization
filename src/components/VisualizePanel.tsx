import { useMemo, useState } from 'react';
import type { Dataset } from '../lib/types';
import { columnStats, inferType, outliersIQR } from '../lib/engine';
import { BarChart, Histogram, Scatter } from '../lib/charts';

export function VisualizePanel({ dataset }: { dataset: Dataset }) {
  const profiles = useMemo(
    () => dataset.columns.map((name, i) => {
      const values = dataset.rows.map((r) => r[i] ?? null);
      return { name, type: inferType(values), values };
    }),
    [dataset]
  );
  const numeric = profiles.filter((p) => p.type === 'numeric');
  const categorical = profiles.filter((p) => p.type === 'categorical');

  const [catCol, setCatCol] = useState(categorical[0]?.name ?? '');
  const [numCol, setNumCol] = useState(numeric[0]?.name ?? '');
  const [xCol, setXCol] = useState(numeric[0]?.name ?? '');
  const [yCol, setYCol] = useState(numeric[1]?.name ?? numeric[0]?.name ?? '');

  const catData = useMemo(() => {
    const ci = dataset.columns.indexOf(catCol);
    if (ci < 0) return [];
    const counts = new Map<string, number>();
    dataset.rows.forEach((r) => {
      const v = r[ci];
      if (v !== null) counts.set(String(v), (counts.get(String(v)) ?? 0) + 1);
    });
    return [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
  }, [dataset, catCol]);

  const numStats = useMemo(() => {
    const ci = dataset.columns.indexOf(numCol);
    if (ci < 0) return null;
    const values = dataset.rows.map((r) => r[ci] ?? null);
    const s = columnStats(values);
    const iqr = s.q3 - s.q1;
    return { values, bounds: { lo: s.q1 - 1.5 * iqr, hi: s.q3 + 1.5 * iqr }, s };
  }, [dataset, numCol]);

  const scatterPoints = useMemo(() => {
    const xi = dataset.columns.indexOf(xCol);
    const yi = dataset.columns.indexOf(yCol);
    if (xi < 0 || yi < 0) return [];
    return dataset.rows
      .map((r) => ({ x: r[xi], y: r[yi] }))
      .filter((p): p is { x: number; y: number } => typeof p.x === 'number' && typeof p.y === 'number');
  }, [dataset, xCol, yCol]);

  if (!dataset.rows.length) {
    return <p className="text-sm text-slate-400">Load a dataset to see visualizations.</p>;
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        {/* Categorical breakdown */}
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Category</span>
            <select value={catCol} onChange={(e) => setCatCol(e.target.value)} className="rounded border border-slate-300 px-2 py-1 text-xs">
              {categorical.map((c) => <option key={c.name}>{c.name}</option>)}
            </select>
          </div>
          <BarChart data={catData} title={`Count by ${catCol || '—'}`} subtitle="Top 10 categories" width={0} height={0} />
        </div>

        {/* Numeric histogram */}
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Metric</span>
            <select value={numCol} onChange={(e) => setNumCol(e.target.value)} className="rounded border border-slate-300 px-2 py-1 text-xs">
              {numeric.map((c) => <option key={c.name}>{c.name}</option>)}
            </select>
          </div>
          {numStats && (
            <Histogram
              values={numStats.values}
              bounds={numStats.bounds}
              title={`Distribution of ${numCol}`}
              subtitle={`mean ${numStats.s.mean.toFixed(1)} · median ${numStats.s.median.toFixed(1)} · std ${numStats.s.std.toFixed(1)}`}
              width={0}
              height={0}
            />
          )}
        </div>
      </div>

      {/* Scatter */}
      {numeric.length >= 2 && (
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>X</span>
            <select value={xCol} onChange={(e) => setXCol(e.target.value)} className="rounded border border-slate-300 px-2 py-1 text-xs">
              {numeric.map((c) => <option key={c.name}>{c.name}</option>)}
            </select>
            <span>Y</span>
            <select value={yCol} onChange={(e) => setYCol(e.target.value)} className="rounded border border-slate-300 px-2 py-1 text-xs">
              {numeric.map((c) => <option key={c.name}>{c.name}</option>)}
            </select>
          </div>
          <Scatter points={scatterPoints} xLabel={xCol} yLabel={yCol} title={`${yCol} vs ${xCol}`} subtitle={`${scatterPoints.length} points`} width={0} height={0} />
        </div>
      )}

      {/* Key insight cards */}
      {numeric.length > 0 && (
        <div className="grid gap-3 md:grid-cols-3">
          {numeric.slice(0, 3).map((c) => {
            const s = columnStats(c.values);
            const outliers = outliersIQR(c.values).length;
            return (
              <div key={c.name} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-700">{c.name}</div>
                <dl className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-slate-500">
                  <dt>Total</dt><dd className="text-right font-medium text-slate-700">{s.count}</dd>
                  <dt>Mean</dt><dd className="text-right font-medium text-slate-700">{s.mean.toFixed(2)}</dd>
                  <dt>Min / Max</dt><dd className="text-right font-medium text-slate-700">{s.min.toFixed(1)} / {s.max.toFixed(1)}</dd>
                  <dt>Outliers</dt><dd className={`text-right font-medium ${outliers ? 'text-rose-600' : 'text-emerald-600'}`}>{outliers}</dd>
                </dl>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
