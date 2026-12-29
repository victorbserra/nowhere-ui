import Papa from "papaparse";
import { useEffect, useState } from "react";

export type FieldType = "text" | "number" | "date";
export type DataRow = Record<string, string | number | null> & { rowId: string };
/** Exactly one of them. Text and dates can only be counted. */
export type Measure = { sum: string } | { average: string } | { count: true };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (text: string) => DAY.test(text) && new Date(`${text}T00:00:00Z`).toJSON()?.slice(0, 10) === text;

/** Numbers use a point for decimals and no thousands separator. Dates are YYYY-MM-DD. */
export function parseCsv(text: string, fields: Record<string, FieldType>): { rows: DataRow[]; invalid: number } {
  const { data, meta } = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: "greedy", transformHeader: (name) => name.trim() });
  const missing = Object.keys(fields).filter((field) => !meta.fields?.includes(field));
  if (missing.length) throw new Error(`Missing columns: ${missing.join(", ")}`);
  return toRows(data, fields);
}

/** Records as the screens use them. What does not fit its type is left blank and counted. */
export function toRows(records: Record<string, unknown>[], fields: Record<string, FieldType>): { rows: DataRow[]; invalid: number } {
  let invalid = 0;
  const rows = records.map((record, index) => {
    const row: DataRow = { rowId: String(index + 1) };
    for (const [field, type] of Object.entries(fields)) {
      const found = record?.[field];
      const value = typeof found === "object" ? "" : String(found ?? "").trim();
      const valid = type === "text" || (type === "number" ? Number.isFinite(Number(value)) : isDay(value));
      if (value && !valid) invalid++;
      row[field] = !value || !valid ? null : type === "number" ? Number(value) : value;
    }
    return row;
  });
  return { rows, invalid };
}

export type DataState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; rows: DataRow[]; invalid: number };

/** Keep `fields` outside the component, so the file is not read again on every render. */
export function useCsv(url: string, fields: Record<string, FieldType>) {
  const [state, setState] = useState<DataState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    setState({ status: "loading" });
    fetch(url, { signal: request.signal })
      .then((response) => {
        // A dev server answers unknown files with its HTML page and status 200.
        if (!response.ok || response.headers.get("content-type")?.includes("html")) throw new Error(`File not found: ${url}`);
        return response.text();
      })
      .then((text) => setState({ status: "ready", ...parseCsv(text, fields) }))
      .catch((error: Error) => { if (!request.signal.aborted) setState({ status: "error", message: error.message }); });
    return () => request.abort();
  }, [url, fields, attempt]);
  return { state, retry: () => setAttempt((n) => n + 1) };
}

/** `null` when there is no value to measure, which is not the same as zero. */
export function measure(rows: DataRow[], by: Measure): number | null {
  if ("count" in by) return rows.length;
  const field = "sum" in by ? by.sum : by.average;
  const values = rows.map((row) => row[field]).filter((value) => typeof value === "number");
  if (!values.length) return null;
  const total = values.reduce((sum, value) => sum + value, 0);
  return "sum" in by ? total : total / values.length;
}

function group(rows: DataRow[], key: (row: DataRow) => string | null) {
  const groups = new Map<string, DataRow[]>();
  for (const row of rows) {
    const name = key(row);
    if (name === null) continue;
    const members = groups.get(name);
    if (members) members.push(row);
    else groups.set(name, [row]);
  }
  return groups;
}

/** One point per month, in order, with the empty months in between. Months are "YYYY-MM". */
export function byMonth(rows: DataRow[], field: string, by: Measure) {
  const groups = group(rows, (row) => (row[field] === null ? null : String(row[field]).slice(0, 7)));
  const months = [...groups.keys()].sort();
  const points: { month: string; value: number }[] = [];
  for (let month = months[0]; month && month <= months.at(-1)!; ) {
    points.push({ month, value: measure(groups.get(month) ?? [], by) ?? 0 });
    const [year, number] = month.split("-").map(Number);
    month = number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, "0")}`;
  }
  return points;
}

/** The largest groups first. */
export function byGroup(rows: DataRow[], field: string, by: Measure, limit = 8) {
  return [...group(rows, (row) => (row[field] === null ? null : String(row[field])))]
    .map(([label, members]) => ({ label, value: measure(members, by) ?? 0 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export const optionsOf = (rows: DataRow[], field: string) =>
  [...new Set(rows.map((row) => row[field]))].filter((value) => value !== null).map(String).sort((a, b) => a.localeCompare(b));

/** Newest day of a date field. */
export const latest = (rows: DataRow[], field: string) => rows.reduce<string | undefined>((newest, row) => (row[field] !== null && (!newest || String(row[field]) > newest) ? String(row[field]) : newest), undefined);

/** Applies the new order of some rows to the full list. The other rows keep their place. */
export function mergeOrder(all: DataRow[], moved: DataRow[]) {
  const ids = new Set(moved.map((row) => row.rowId));
  let next = 0;
  return all.map((row) => (ids.has(row.rowId) ? moved[next++] : row));
}
