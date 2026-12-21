import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3, Database, Download, Eraser, FileSpreadsheet,
  Play, Save, Sparkles, Trash2, Upload,
} from 'lucide-react';
import { SAMPLE_CSV } from './lib/sampleData';
import { applyOp, parseCSV, rowsToCSV, runPipeline } from './lib/engine';
import { useDatasets, saveDataset, deleteDataset } from './lib/store';
import type { CleaningOp, Dataset, OpType } from './lib/types';
import { DataTable } from './components/DataTable';
import { CleanPanel } from './components/CleanPanel';
import { VisualizePanel } from './components/VisualizePanel';

type Tab = 'explore' | 'clean' | 'visualize';

export default function App() {
  const [rawCsv, setRawCsv] = useState<string>(SAMPLE_CSV);
  const [ops, setOps] = useState<CleaningOp[]>([]);
  const [tab, setTab] = useState<Tab>('explore');
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [datasetName, setDatasetName] = useState('Sample Sales Data');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { datasets, refresh } = useDatasets();

  const raw: Dataset = useMemo(() => parseCSV(rawCsv), [rawCsv]);
  const { dataset: clean } = useMemo(() => runPipeline(raw, ops), [raw, ops]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const loadCsv = (csv: string, name: string) => {
    setRawCsv(csv);
    setOps([]);
    setDatasetName(name);
    setTab('explore');
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => loadCsv(String(reader.result), file.name.replace(/\.csv$/i, ''));
    reader.readAsText(file);
  };

  const applyOpLocal = (type: OpType, params: Record<string, string | number | boolean>, label: string) => {
    setOps((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        type,
        params,
        label,
        rowsBefore: raw.rows.length,
        rowsAfter: raw.rows.length,
        createdAt: new Date().toISOString(),
      },
    ]);
    showToast(`Applied: ${label}`);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveDataset(datasetName, rawCsv, ops);
      await refresh();
      showToast('Dataset saved');
    } catch (e) {
      showToast(e instanceof Error ? `Save failed: ${e.message}` : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDataset(id);
      await refresh();
      showToast('Dataset deleted');
    } catch (e) {
      showToast(e instanceof Error ? `Delete failed: ${e.message}` : 'Delete failed');
    }
  };

  useEffect(() => {
    if (ops.length === 0) return;
    setTab('clean');
  }, [ops.length]);

  const downloadClean = () => {
    const csv = rowsToCSV(clean.columns, clean.rows);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${datasetName}-cleaned.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
              <BarChart3 size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">Data Cleaning & Visualization Studio</h1>
              <p className="text-xs text-slate-500">Clean messy CSVs and turn them into insights — no code required</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => loadCsv(SAMPLE_CSV, 'Sample Sales Data')}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Sparkles size={14} /> Sample
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Upload size={14} /> Upload CSV
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
            />
            <button
              onClick={downloadClean}
              disabled={!clean.rows.length}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <Download size={14} /> Export
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
            >
              <Save size={14} /> {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Tabs */}
        <nav className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {([
            ['explore', 'Data', <FileSpreadsheet key="i" size={15} />],
            ['clean', 'Clean', <Eraser key="i" size={15} />],
            ['visualize', 'Visualize', <BarChart3 key="i" size={15} />],
          ] as [Tab, string, JSX.Element][]).map(([id, label, icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                tab === id ? 'bg-teal-700 text-white shadow' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {icon} {label}
            </button>
          ))}
        </nav>

        <div className="mt-6">
          {tab === 'explore' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-800">Load your data</h2>
                    <p className="text-xs text-slate-500">Paste CSV text or upload a file. The dataset name is used when saving.</p>
                  </div>
                  <input
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    placeholder="Dataset name"
                  />
                </div>
                <textarea
                  value={rawCsv}
                  onChange={(e) => {
                    setRawCsv(e.target.value);
                    setOps([]);
                  }}
                  rows={5}
                  spellCheck={false}
                  className="mt-3 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
                  placeholder="Paste CSV here…"
                />
                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={() => setRawCsv(rawCsv)}
                    className="flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
                  >
                    <Play size={13} /> Parse data
                  </button>
                  <span className="text-xs text-slate-400">
                    {raw.rows.length} rows × {raw.columns.length} columns parsed
                  </span>
                </div>
              </section>
              <DataTable dataset={clean} />
            </div>
          )}

          {tab === 'clean' && (
            <CleanPanel
              raw={raw}
              clean={clean}
              ops={ops}
              onApply={applyOpLocal}
              onUndo={() => setOps((prev) => prev.slice(0, -1))}
            />
          )}

          {tab === 'visualize' && <VisualizePanel dataset={clean} />}
        </div>

        {/* Saved datasets */}
        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Database size={16} className="text-teal-700" />
            <h2 className="text-sm font-semibold text-slate-800">Saved datasets</h2>
          </div>
          {datasets.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">Nothing saved yet — click Save to keep your work.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {datasets.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <div className="text-sm font-medium text-slate-700">{d.name}</div>
                    <div className="text-[11px] text-slate-400">
                      saved {new Date(d.created_at).toLocaleString()} · {d.operations.length} cleaning step(s)
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => loadCsv(d.raw_csv, d.name)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                    >
                      Open
                    </button>
                    <button
                      onClick={() => handleDelete(d.id)}
                      className="flex items-center gap-1 rounded border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
