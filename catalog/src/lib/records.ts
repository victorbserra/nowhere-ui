import { useMemo } from "react";
import { useCsv, type DataRow, type DataState, type FieldType } from "@/lib/data";
import { useStored } from "@/lib/storage";

const isRows = (value: unknown): value is DataRow[] => Array.isArray(value) && value.every((row) => typeof row?.rowId === "string");

/**
 * Records that can be changed. They start from the CSV file, and the changes stay in this browser only.
 * To keep them on a server, give the data a `url` in nowhere.json: the screens then use `useServerRecords`.
 */
export function useRecords(name: string, url: string, fields: Record<string, FieldType>) {
  const csv = useCsv(url, fields);
  const [stored, update] = useStored(name, isRows);
  const empty = useMemo(() => Object.fromEntries(Object.keys(fields).map((field) => [field, null])), [fields]);
  // Records saved before a field existed do not have it.
  const state = useMemo<DataState>(() => (stored ? { status: "ready", rows: stored.map((row) => ({ ...empty, ...row })), invalid: 0 } : csv.state), [stored, csv.state, empty]);
  const initial = csv.state.status === "ready" ? csv.state.rows : [];

  /** Without `rowId`, adds a record. Fields that are not in `values` keep what they had. Saves all of them or none. */
  async function saveMany(changes: { rowId?: string; values: Record<string, unknown> }[]): Promise<DataRow[]> {
    const batch = changes.map(({ rowId, values }) => ({ id: rowId ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`, values }));
    let saved: DataRow[] = [];
    update((current) => {
      const rows = new Map((current ?? initial).map((row) => [row.rowId, row]));
      saved = batch.map(({ id, values }) => ({ ...empty, ...rows.get(id), ...values, rowId: id }) as DataRow);
      const added = saved.filter(({ rowId }) => !rows.has(rowId));
      for (const row of saved) if (rows.has(row.rowId)) rows.set(row.rowId, row);
      return [...added, ...rows.values()];
    });
    return saved;
  }
  const save = async (values: Record<string, unknown>, rowId?: string) => (await saveMany([{ values, rowId }]))[0];
  /** Returns how to put them back where they were. */
  async function removeMany(rowIds: string[]) {
    const gone = new Set(rowIds);
    let before: DataRow[] = [];
    update((current) => {
      before = current ?? initial;
      return before.filter((row) => !gone.has(row.rowId));
    });
    return async () => update((current) => {
      const rows = [...(current ?? [])];
      const here = new Set(rows.map(({ rowId }) => rowId));
      before.forEach((row, index) => { if (gone.has(row.rowId) && !here.has(row.rowId)) rows.splice(index, 0, row); });
      return rows;
    });
  }
  const remove = (rowId: string) => removeMany([rowId]);
  async function reorder(rows: DataRow[]) {
    update(() => rows);
  }
  return { state, retry: csv.retry, save, saveMany, remove, removeMany, reorder };
}
