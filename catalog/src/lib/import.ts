import Papa from "papaparse";
import { isDay, type DataRow } from "@/lib/data";

export interface ImportField {
  id: string;
  label: string;
  /** Default: "text". */
  type?: "text" | "number" | "date";
  input?: "email" | "tel" | "url";
  required?: boolean;
  options?: string[];
}
export interface ImportTable {
  header: string[];
  /** `line` is the row number a spreadsheet shows. */
  rows: { line: number; cells: string[] }[];
}
/** How the file writes numbers and dates. ISO dates (2026-01-31) are always understood. */
export interface ImportFormat {
  decimal: "." | ",";
  dates: "dmy" | "mdy";
}
export type ImportReason = "required" | "invalidNumber" | "invalidDate" | "invalidEmail" | "invalidUrl" | "invalidOption" | "repeatedRow";
export interface ImportProblem { line: number; field: ImportField; value: string; reason: ImportReason }
/** With `rowId`, changes that record. */
export interface ImportChange { rowId?: string; values: Record<string, string | number | null> }

/** Spreadsheets save CSV as UTF-8, UTF-16 or, in many countries, Windows-1252. */
export function decodeText(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { return new TextDecoder("windows-1252").decode(bytes); }
}

/** `null` when it is not a table with a header and at least one row. */
export function readTable(text: string): ImportTable | null {
  const clean = text.replace(/^\uFEFF/, "");
  // Blank lines confuse the guess, but they count for the line numbers.
  const { delimiter } = Papa.parse(clean, { preview: 20, skipEmptyLines: "greedy" }).meta;
  const { data, errors } = Papa.parse<string[]>(clean, { delimiter });
  if (errors.some(({ type }) => type === "Quotes")) return null;
  const [header, ...rows] = data.map((cells, index) => ({ line: index + 1, cells })).filter(({ cells }) => cells.some((cell) => cell.trim()));
  return header && rows.length ? { header: header.cells.map((name) => name.trim()), rows } : null;
}

const plain = (text: string) => text.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

/** Column of each field, by name. -1 when no column has the name. */
export function matchColumns(fields: ImportField[], header: string[]): Record<string, number> {
  const names = header.map(plain);
  return Object.fromEntries(fields.map(({ id, label }) => [id, names.findIndex((name) => name !== "" && (name === plain(label) || name === plain(id)))]));
}

export function localFormat(locale: string): ImportFormat {
  const order = new Intl.DateTimeFormat(locale).formatToParts(0).map(({ type }) => type);
  return {
    decimal: new Intl.NumberFormat(locale).formatToParts(1.1).find(({ type }) => type === "decimal")?.value === "," ? "," : ".",
    dates: order.indexOf("day") < order.indexOf("month") ? "dmy" : "mdy",
  };
}

function toNumber(text: string, decimal: "." | ",") {
  const bare = text.replace(/[\s\p{Sc}]|R(?=\$)/gu, "");
  const [group, point] = decimal === "," ? ["\\.", ","] : [",", "\\."];
  if (!new RegExp(`^-?(\\d+|\\d{1,3}(${group}\\d{3})+)(${point}\\d+)?$`).test(bare)) return null;
  return Number(bare.replace(new RegExp(group, "g"), "").replace(",", "."));
}

function toDay(text: string, order: "dmy" | "mdy") {
  if (isDay(text)) return text;
  const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
  if (!match) return null;
  const [day, month] = order === "dmy" ? [match[1], match[2]] : [match[2], match[1]];
  const iso = `${match[3]}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  return isDay(iso) ? iso : null;
}

/** The same check the browser does in a form. */
function fits(type: "email" | "url", value: string) {
  const input = document.createElement("input");
  input.type = type;
  input.value = value;
  return !input.validity.typeMismatch;
}

function convert(text: string, field: ImportField, format: ImportFormat): { value: string | number } | { reason: ImportReason } {
  if (field.type === "number") {
    const value = toNumber(text, format.decimal);
    return value === null ? { reason: "invalidNumber" } : { value };
  }
  if (field.type === "date") {
    const value = toDay(text, format.dates);
    return value === null ? { reason: "invalidDate" } : { value };
  }
  if (field.options) {
    const value = field.options.find((option) => option.toLowerCase() === text.toLowerCase());
    return value === undefined ? { reason: "invalidOption" } : { value };
  }
  if (field.input === "email" && !fits("email", text)) return { reason: "invalidEmail" };
  if (field.input === "url" && !fits("url", text)) return { reason: "invalidUrl" };
  return { value: text };
}

/**
 * Splits the file into what can be saved and what cannot. A row with any problem stays out.
 * With `match`, a row whose value is already in `existing` changes that record, and its blank cells keep what was there.
 */
export function checkRows(table: ImportTable, fields: ImportField[], columns: Record<string, number>, format: ImportFormat, existing: DataRow[], match?: string) {
  const same = (value: unknown) => String(value).trim().toLowerCase();
  const known = new Map(match ? existing.filter((row) => row[match] != null).map((row) => [same(row[match]), row.rowId]) : []);
  const seen = new Set<string>();
  const changes: ImportChange[] = [];
  const problems: ImportProblem[] = [];
  let skipped = 0;
  for (const { line, cells } of table.rows) {
    const values: ImportChange["values"] = {};
    const found: ImportProblem[] = [];
    for (const field of fields) {
      const column = columns[field.id];
      if (column < 0) continue;
      // Our own export puts ' before text that looks like a formula.
      const text = (cells[column] ?? "").trim().replace(/^'(?=[=@+-])/, "");
      if (!text) { values[field.id] = null; continue; }
      const result = convert(text, field, format);
      if ("reason" in result) found.push({ line, field, value: text, reason: result.reason });
      else values[field.id] = result.value;
    }
    const id = match && values[match] != null ? same(values[match]) : undefined;
    const rowId = id === undefined ? undefined : known.get(id);
    const matchField = fields.find((field) => field.id === match);
    if (id !== undefined && matchField) {
      if (seen.has(id)) found.push({ line, field: matchField, value: String(values[match!]), reason: "repeatedRow" });
      seen.add(id);
    }
    // A record that exists already has its required fields.
    if (rowId === undefined) for (const field of fields) if (field.required && values[field.id] === null) found.push({ line, field, value: "", reason: "required" });
    if (found.length) { problems.push(...found); skipped++; continue; }
    changes.push(rowId === undefined ? { values } : { rowId, values: Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null)) });
  }
  return { changes, problems, skipped, updated: changes.filter(({ rowId }) => rowId !== undefined).length };
}
