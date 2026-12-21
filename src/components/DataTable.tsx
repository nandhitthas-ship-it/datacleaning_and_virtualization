import { useState } from 'react';
import type { Dataset } from '../lib/types';
import { MISSING_TOKENS } from '../lib/engine';

const PAGE_SIZE = 10;

export function DataTable({ dataset }: { dataset: Dataset }) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(dataset.rows.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const rows = dataset.rows.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  if (!dataset.columns.length) {
    return <p className="text-sm text-slate-400">Load a dataset to see rows here.</p>;
  }

  const isBlank = (v: unknown) => v === null || (typeof v === 'string' && MISSING_TOKENS.has(v.trim().toLowerCase()));

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-400">#</th>
              {dataset.columns.map((c) => (
                <th key={c} className="px-3 py-2 text-left text-xs font-semibold text-slate-700 whitespace-nowrap">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.map((r, ri) => (
              <tr key={ri} className="hover:bg-teal-50/40">
                <td className="px-3 py-1.5 text-xs text-slate-400">{safePage * PAGE_SIZE + ri + 1}</td>
                {r.map((cell, ci) => (
                  <td
                    key={ci}
                    className={`px-3 py-1.5 whitespace-nowrap ${isBlank(cell) ? 'bg-rose-50 text-rose-400 italic' : 'text-slate-700'}`}
                  >
                    {isBlank(cell) ? 'missing' : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span>
          Rows {safePage * PAGE_SIZE + 1}–{Math.min(dataset.rows.length, (safePage + 1) * PAGE_SIZE)} of {dataset.rows.length}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            disabled={safePage >= pageCount - 1}
            className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
