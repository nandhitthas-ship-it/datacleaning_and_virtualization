import { useMemo } from 'react';
import type { CleaningOp, Dataset, OpType } from '../lib/types';
import { duplicatesCount, outliersIQR, profileColumns } from '../lib/engine';
import { MissingBar, BoxPlot } from '../lib/charts';

interface Props {
  raw: Dataset;
  clean: Dataset;
  ops: CleaningOp[];
  onApply: (type: OpType, params: Record<string, string | number | boolean>, label: string) => void;
  onUndo: () => void;
}

export function CleanPanel({ raw, clean, ops, onApply, onUndo }: Props) {
  const profiles = useMemo(() => profileColumns(clean), [clean]);
  const dupes = useMemo(() => duplicatesCount(clean), [clean]);
  const totalMissing = profiles.reduce((a, p) => a + p.missingCount, 0);

  const numericCols = profiles.filter((p) => p.type === 'numeric').map((p) => p.name);
  const categoricalCols = profiles.filter((p) => p.type === 'categorical' && p.name.toLowerCase() !== 'order date').map((p) => p.name);

  const missingPerColumn = clean.columns.map((name, i) => {
    const values = clean.rows.map((r) => r[i] ?? null);
    return { name, missing: values.filter((v) => v === null).length, total: clean.rows.length };
  });

  return (
    <div className="space-y-5">
      {/* Quality scorecards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <ScoreCard label="Rows" value={clean.rows.length} sub={`raw: ${raw.rows.length}`} tone="slate" />
        <ScoreCard label="Missing cells" value={totalMissing} sub={totalMissing === 0 ? 'all filled' : 'need attention'} tone={totalMissing ? 'amber' : 'emerald'} />
        <ScoreCard label="Duplicate rows" value={dupes} sub={dupes === 0 ? 'none found' : 'can be removed'} tone={dupes ? 'rose' : 'emerald'} />
        <ScoreCard label="Ops applied" value={ops.length} sub={ops.length ? 'pipeline running' : 'pipeline empty'} tone="cyan" />
      </div>

      {/* Missing values */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800">Missing values by column</h3>
        <div className="mt-4">
          <MissingBar columns={missingPerColumn} />
        </div>
      </section>

      {/* Outliers */}
      {numericCols.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Distributions & outliers (IQR rule)</h3>
          <p className="mt-0.5 text-xs text-slate-500">Red dots fall outside 1.5×IQR — candidates for clipping.</p>
          <div className="mt-4 space-y-4">
            {numericCols.map((name) => {
              const ci = clean.columns.indexOf(name);
              const values = clean.rows.map((r) => r[ci] ?? null);
              const outIdx = outliersIQR(values);
              return (
                <div key={name}>
                  <BoxPlot values={values} label={`${name}${outIdx.length ? ` — ${outIdx.length} outlier(s)` : ''}`} />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Cleaning actions */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Cleaning actions</h3>
          <button
            onClick={onUndo}
            disabled={!ops.length}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Undo last
          </button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <ActionCard
            title="Drop rows with missing values"
            description="Removes every row containing a blank cell."
            disabled={totalMissing === 0}
            onClick={() => onApply('dropna', {}, 'Drop rows with missing values')}
          />
          <ActionCard
            title="Remove duplicate rows"
            description="Keeps the first occurrence of identical rows."
            disabled={dupes === 0}
            onClick={() => onApply('removeDuplicates', {}, 'Remove duplicate rows')}
          />
          <FillNAForm columns={clean.columns} numeric={numericCols} onApply={onApply} />
          <ClipForm columns={numericCols} onApply={onApply} />
          <StandardizeForm columns={categoricalCols} onApply={onApply} />
          <DropColumnForm columns={clean.columns} onApply={onApply} />
        </div>
      </section>

      {/* Pipeline history */}
      {ops.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Cleaning pipeline</h3>
          <ol className="mt-3 space-y-2">
            {ops.map((op, i) => (
              <li key={op.id} className="flex items-center gap-3 text-xs">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-100 font-semibold text-teal-800">{i + 1}</span>
                <span className="text-slate-700">{op.label}</span>
                {op.rowsBefore !== op.rowsAfter && (
                  <span className="text-slate-400">({op.rowsBefore} → {op.rowsAfter} rows)</span>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function ScoreCard({ label, value, sub, tone }: { label: string; value: number; sub: string; tone: 'slate' | 'amber' | 'rose' | 'emerald' | 'cyan' }) {
  const tones = {
    slate: 'border-slate-200',
    amber: 'border-amber-300 bg-amber-50',
    rose: 'border-rose-300 bg-rose-50',
    emerald: 'border-emerald-300 bg-emerald-50',
    cyan: 'border-cyan-300 bg-cyan-50',
  };
  return (
    <div className={`rounded-xl border bg-white p-4 shadow-sm transition-colors ${tones[tone]}`}>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-800">{value.toLocaleString()}</div>
      <div className="text-[11px] text-slate-400">{sub}</div>
    </div>
  );
}

function ActionCard({ title, description, onClick, disabled }: { title: string; description: string; onClick: () => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
      <div>
        <div className="text-xs font-semibold text-slate-700">{title}</div>
        <div className="text-[11px] text-slate-400">{description}</div>
      </div>
      <button
        onClick={onClick}
        disabled={disabled}
        className="shrink-0 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Apply
      </button>
    </div>
  );
}

function FillNAForm({ columns, numeric, onApply }: { columns: string[]; numeric: string[]; onApply: Props['onApply'] }) {
  const hasMissing = columns.length > 0;
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="text-xs font-semibold text-slate-700">Fill missing values</div>
      <form
        className="mt-2 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget;
          const col = (f.elements.namedItem('col') as HTMLSelectElement).value;
          const method = (f.elements.namedItem('method') as HTMLSelectElement).value;
          onApply('fillna', { column: col, method }, `Fill missing in "${col}" (${method})`);
        }}
      >
        <select name="col" className="rounded border border-slate-300 px-2 py-1 text-xs">
          {columns.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select name="method" className="rounded border border-slate-300 px-2 py-1 text-xs">
          {numeric.length > 0 && <option value="mean">mean</option>}
          {numeric.length > 0 && <option value="median">median</option>}
          <option value="mode">mode</option>
          <option value="custom">custom value</option>
        </select>
        <input name="value" placeholder="value" className="w-20 rounded border border-slate-300 px-2 py-1 text-xs" />
        <button type="submit" disabled={!hasMissing} className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800 disabled:opacity-40">
          Fill
        </button>
      </form>
    </div>
  );
}

function ClipForm({ columns, onApply }: { columns: string[]; onApply: Props['onApply'] }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="text-xs font-semibold text-slate-700">Clip outliers (1.5×IQR)</div>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const col = (e.currentTarget.elements.namedItem('col') as HTMLSelectElement).value;
          onApply('clipOutliers', { column: col }, `Clip outliers in "${col}"`);
        }}
      >
        <select name="col" className="rounded border border-slate-300 px-2 py-1 text-xs">
          {columns.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button type="submit" disabled={!columns.length} className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800 disabled:opacity-40">
          Clip
        </button>
      </form>
    </div>
  );
}

function StandardizeForm({ columns, onApply }: { columns: string[]; onApply: Props['onApply'] }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="text-xs font-semibold text-slate-700">Standardize text</div>
      <form
        className="mt-2 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget;
          const col = (f.elements.namedItem('col') as HTMLSelectElement).value;
          const mode = (f.elements.namedItem('mode') as HTMLSelectElement).value;
          onApply('standardizeText', { column: col, mode }, `Standardize "${col}" (${mode}case, trim)`);
        }}
      >
        <select name="col" className="rounded border border-slate-300 px-2 py-1 text-xs">
          {columns.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select name="mode" className="rounded border border-slate-300 px-2 py-1 text-xs">
          <option value="title">Title</option>
          <option value="lower">lower</option>
          <option value="upper">UPPER</option>
        </select>
        <button type="submit" disabled={!columns.length} className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800 disabled:opacity-40">
          Apply
        </button>
      </form>
    </div>
  );
}

function DropColumnForm({ columns, onApply }: { columns: string[]; onApply: Props['onApply'] }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="text-xs font-semibold text-slate-700">Rename a column</div>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget;
          const col = (f.elements.namedItem('col') as HTMLSelectElement).value;
          const name = (f.elements.namedItem('name') as HTMLInputElement).value.trim();
          if (!name) return;
          onApply('renameColumn', { index: columns.indexOf(col), name }, `Rename "${col}" to "${name}"`);
        }}
      >
        <select name="col" className="rounded border border-slate-300 px-2 py-1 text-xs">
          {columns.map((c, i) => <option key={c} value={i}>{c}</option>)}
        </select>
        <input name="name" placeholder="new name" className="w-24 rounded border border-slate-300 px-2 py-1 text-xs" />
        <button type="submit" className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800">
          Rename
        </button>
      </form>
    </div>
  );
}
