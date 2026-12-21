import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { CleaningOp } from './types';

export interface SavedDataset {
  id: string;
  name: string;
  raw_csv: string;
  operations: CleaningOp[];
  created_at: string;
}

export async function listDatasets(): Promise<SavedDataset[]> {
  const { data, error } = await supabase
    .from('datasets')
    .select('id, name, raw_csv, operations, created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as SavedDataset[];
}

export async function saveDataset(name: string, rawCsv: string, operations: CleaningOp[]): Promise<string> {
  const { data, error } = await supabase
    .from('datasets')
    .insert({ name, raw_csv: rawCsv, operations })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

export async function deleteDataset(id: string): Promise<void> {
  const { error } = await supabase.from('datasets').delete().eq('id', id);
  if (error) throw error;
}

export function useDatasets() {
  const [datasets, setDatasets] = useState<SavedDataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    try {
      const list = await listDatasets();
      setDatasets(list);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load saved datasets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  return { datasets, loading, error, refresh };
}
