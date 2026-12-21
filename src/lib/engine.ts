import type { CellValue, CleaningOp, ColumnMeta, Dataset, OpType } from './types';

export const MISSING_TOKENS = new Set(['', 'na', 'n/a', 'nan', 'null', 'none', '-', '--', '?']);

/* ---------------- CSV parsing ---------------- */

export function parseCSV(csv: string): Dataset {
  const out: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (c === '"') {
      if (inQuotes && csv[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push(cur.trim());
      cur = '';
    } else if ((c === '\n' || c === '\r') && !inQuotes) {
      if (c === '\r' && csv[i + 1] === '\n') i++;
      row.push(cur.trim());
      if (row.length > 1 || row[0] !== '') out.push(row);
      row = [];
      cur = '';
    } else {
      cur += c;
    }
  }
  if (cur !== '' || row.length > 0) {
    row.push(cur.trim());
    if (row.length > 1 || row[0] !== '') out.push(row);
  }

  return buildDataset(out);
}

export function rowsToCSV(columns: string[], rows: CellValue[][]): string {
  const esc = (v: CellValue) => {
    const s = v === null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}

function buildDataset(table: string[][]): Dataset {
  if (table.length === 0) return { columns: [], rows: [] };
  const columns = table[0].map((h, i) => (h === '' ? `column_${i + 1}` : h));
  const rows = table.slice(1).map((r) => {
    const filled = [...r];
    while (filled.length < columns.length) filled.push('');
    return filled.slice(0, columns.length).map((v) => coerce(v));
  });
  return { columns, rows };
}

function coerce(raw: string): CellValue {
  const v = raw.trim();
  if (MISSING_TOKENS.has(v.toLowerCase())) return null;
  const num = Number(v.replace(/,/g, ''));
  if (v !== '' && !isNaN(Number(v.replace(/,/g, ''))) && /^-?[\d,]+(\.\d+)?%?$/.test(v)) {
    const cleaned = v.replace(/,/g, '');
    return cleaned.endsWith('%') ? Number(cleaned.slice(0, -1)) : Number(cleaned);
  }
  void num;
  return v;
}

/* ---------------- Column analysis ---------------- */

export function inferType(values: CellValue[]): 'numeric' | 'categorical' | 'id' {
  const nonNull = values.filter((v) => v !== null);
  if (nonNull.length === 0) return 'categorical';
  const numericRatio =
    nonNull.filter((v) => typeof v === 'number').length / nonNull.length;
  if (numericRatio > 0.8) return 'numeric';
  const unique = new Set(nonNull.map(String));
  if (unique.size > nonNull.length * 0.9 && nonNull.length > 12) return 'id';
  return 'categorical';
}

export function columnStats(values: CellValue[]) {
  const nums = values.filter((v): v is number => typeof v === 'number');
  const nonNull = values.filter((v) => v !== null);
  const sorted = [...nums].sort((a, b) => a - b);
  const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  const q = (p: number) => {
    if (!sorted.length) return 0;
    const idx = (sorted.length - 1) * p;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  };
  return {
    count: nonNull.length,
    missing: values.length - nonNull.length,
    unique: new Set(nonNull.map(String)).size,
    mean,
    median: q(0.5),
    q1: q(0.25),
    q3: q(0.75),
    min: sorted.length ? sorted[0] : 0,
    max: sorted.length ? sorted[sorted.length - 1] : 0,
    std: nums.length > 1 ? Math.sqrt(nums.reduce((a, b) => a + (b - mean) ** 2, 0) / (nums.length - 1)) : 0,
  };
}

export function profileColumns(ds: Dataset): ColumnMeta[] {
  return ds.columns.map((name, ci) => {
    const values = ds.rows.map((r) => r[ci] ?? null);
    const type = inferType(values);
    const nonNull = values.filter((v) => v !== null);
    return {
      name,
      type,
      missingCount: values.length - nonNull.length,
      uniqueCount: new Set(nonNull.map(String)).size,
    };
  });
}

export function duplicatesCount(ds: Dataset): number {
  const seen = new Set<string>();
  let dupes = 0;
  for (const r of ds.rows) {
    const key = JSON.stringify(r.map((v) => (v === null ? '' : v)));
    if (seen.has(key)) dupes++;
    else seen.add(key);
  }
  return dupes;
}

export function outliersIQR(values: CellValue[]): number[] {
  const stats = columnStats(values);
  const iqr = stats.q3 - stats.q1;
  const lo = stats.q1 - 1.5 * iqr;
  const hi = stats.q3 + 1.5 * iqr;
  const idx: number[] = [];
  values.forEach((v, i) => {
    if (typeof v === 'number' && (v < lo || v > hi)) idx.push(i);
  });
  return idx;
}

/* ---------------- Cleaning operations ---------------- */

export function applyOp(ds: Dataset, type: OpType, params: Record<string, string | number | boolean>): Dataset {
  switch (type) {
    case 'dropna': {
      const cols = params.columns ? String(params.columns).split(',').map((c) => ds.columns.indexOf(c)).filter((i) => i >= 0) : ds.columns.map((_, i) => i);
      return { columns: ds.columns, rows: ds.rows.filter((r) => cols.every((ci) => r[ci] !== null && r[ci] !== '')) };
    }
    case 'fillna': {
      const ci = ds.columns.indexOf(String(params.column));
      const method = String(params.method);
      if (ci < 0) return ds;
      const colVals = ds.rows.map((r) => r[ci] ?? null);
      const numeric = colVals.every((v) => v === null || typeof v === 'number');
      let fill: CellValue;
      if (method === 'mean') fill = round2(colVals.reduce<number>((a, v) => a + (typeof v === 'number' ? v : 0), 0) / Math.max(1, colVals.filter((v) => typeof v === 'number').length));
      else if (method === 'median') fill = columnStats(colVals).median;
      else if (method === 'mode') {
        const counts = new Map<string, number>();
        colVals.forEach((v) => v !== null && counts.set(String(v), (counts.get(String(v)) ?? 0) + 1));
        const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
        fill = top ? top[0] : null;
      } else fill = params.value !== undefined ? String(params.value) : '';
      return {
        columns: ds.columns,
        rows: ds.rows.map((r) => {
          if (r[ci] !== null) return r;
          const copy = [...r];
          copy[ci] = numeric && method === 'mean' || numeric && method === 'median' ? Number(fill) : fill;
          return copy;
        }),
      };
    }
    case 'removeDuplicates': {
      const seen = new Set<string>();
      const rows: CellValue[][] = [];
      for (const r of ds.rows) {
        const key = JSON.stringify(r.map((v) => (v === null ? '' : v)));
        if (!seen.has(key)) {
          seen.add(key);
          rows.push(r);
        }
      }
      return { columns: ds.columns, rows };
    }
    case 'dropColumn':
      return { columns: ds.columns.filter((_, i) => i !== Number(params.index)), rows: ds.rows.map((r) => r.filter((_, i) => i !== Number(params.index))) };
    case 'renameColumn':
      return { columns: ds.columns.map((c, i) => (i === Number(params.index) ? String(params.name) : c)), rows: ds.rows };
    case 'clipOutliers': {
      const ci = ds.columns.indexOf(String(params.column));
      if (ci < 0) return ds;
      const colVals = ds.rows.map((r) => r[ci] ?? null);
      const s = columnStats(colVals);
      const iqr = s.q3 - s.q1;
      const lo = s.q1 - 1.5 * iqr;
      const hi = s.q3 + 1.5 * iqr;
      return {
        columns: ds.columns,
        rows: ds.rows.map((r) => {
          const v = r[ci];
          if (typeof v !== 'number') return r;
          return [...r.slice(0, ci), Math.min(hi, Math.max(lo, v)), ...r.slice(ci + 1)];
        }),
      };
    }
    case 'standardizeText': {
      const ci = ds.columns.indexOf(String(params.column));
      if (ci < 0) return ds;
      return {
        columns: ds.columns,
        rows: ds.rows.map((r) => {
          const v = r[ci];
          if (typeof v !== 'string') return r;
          let out = v.trim().replace(/\s+/g, ' ');
          if (params.mode === 'lower') out = out.toLowerCase();
          else if (params.mode === 'upper') out = out.toUpperCase();
          else if (params.mode === 'title') out = out.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
          return [...r.slice(0, ci), out, ...r.slice(ci + 1)];
        }),
      };
    }
    default:
      return ds;
  }
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function runPipeline(raw: Dataset, ops: CleaningOp[]): { dataset: Dataset; ops: CleaningOp[] } {
  let current = raw;
  const applied: CleaningOp[] = [];
  for (const op of ops) {
    const rowsBefore = current.rows.length;
    current = applyOp(current, op.type, op.params);
    applied.push({ ...op, rowsBefore, rowsAfter: current.rows.length });
  }
  return { dataset: current, ops: applied };
}
