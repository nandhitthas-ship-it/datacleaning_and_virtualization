export type CellValue = string | number | null;

export interface ColumnMeta {
  name: string;
  type: 'numeric' | 'categorical' | 'id' | 'datetime';
  missingCount: number;
  uniqueCount: number;
}

export interface Dataset {
  columns: string[];
  rows: CellValue[][];
}

export type OpType =
  | 'dropna'
  | 'fillna'
  | 'removeDuplicates'
  | 'dropColumn'
  | 'renameColumn'
  | 'clipOutliers'
  | 'standardizeText'
  | 'fixTypes';

export interface CleaningOp {
  id: string;
  type: OpType;
  params: Record<string, string | number | boolean>;
  label: string;
  rowsBefore: number;
  rowsAfter: number;
  createdAt: string;
}
