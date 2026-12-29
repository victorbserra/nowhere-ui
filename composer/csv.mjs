import Papa from "papaparse";
import { slug } from "./validate.mjs";

/** Spreadsheets save CSV as UTF-8, UTF-16 or, in many countries, Windows-1252. */
export function decode(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { return new TextDecoder("windows-1252").decode(bytes); }
}

const CURRENCY = { R$: "BRL", "€": "EUR", "£": "GBP", "¥": "JPY" };
const isDay = (text) => /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T00:00:00Z`).toJSON()?.slice(0, 10) === text;
const DATE = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/;

function toDay(text, order) {
  if (isDay(text)) return text;
  const match = DATE.exec(text);
  if (!match || !order) return null;
  const [day, month] = order === "dmy" ? [match[1], match[2]] : [match[2], match[1]];
  const iso = `${match[3]}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  return isDay(iso) ? iso : null;
}

function toNumber(text, decimal) {
  const bare = text.replace(/[\s\p{Sc}]|R(?=\$)/gu, "");
  // A code such as 00123 would lose its zeros.
  if (/^-?0\d/.test(bare)) return null;
  const [group, point] = decimal === "," ? ["\\.", ","] : [",", "\\."];
  if (!new RegExp(`^-?(\\d+|\\d{1,3}(${group}\\d{3})+)(${point}\\d+)?$`).test(bare)) return null;
  const value = Number(bare.replace(new RegExp(group, "g"), "").replace(",", "."));
  return Number.isSafeInteger(Math.trunc(value)) ? value : null;
}

/** Names of fields go into code and into the header of the file. */
function fieldName(label, index) {
  const name = label.replace(/[^\p{L}\p{N}_ -]/gu, " ").replace(/\s+/g, " ").trim().replace(/^[- ]+/, "") || `Column ${index + 1}`;
  return /^[\p{L}_]/u.test(name) && !name.startsWith("__") && !["rowId", "constructor", "prototype"].includes(name) ? name : `Column ${name.replace(/^_+/, "")}`;
}

/** A number that names something. Adding it up means nothing. */
export const isCode = (name) => /(^|[\s_-])(id|code|number|no|year|zip|codigo|numero|ano|cep)$/i.test(name.normalize("NFD").replace(/\p{M}/gu, ""));

/**
 * Reads any CSV and works out what each column is.
 * Returns the data source for the spec, and the same file with numbers and dates written the way the screens read them.
 * `dates` is "dmy" or "mdy", for files where 03/04/2026 could be both.
 */
export function readCsv(input, filename, { dates } = {}) {
  const text = (typeof input === "string" ? input : decode(input)).replace(/^\uFEFF/, "");
  const { delimiter } = Papa.parse(text, { preview: 20, skipEmptyLines: "greedy" }).meta;
  const { data, errors } = Papa.parse(text, { delimiter, skipEmptyLines: "greedy" });
  const [header, ...rows] = data;
  if (!header || !rows.length || errors.some(({ type }) => type === "Quotes")) throw new Error(`${filename} is not a CSV with a header and at least one row`);

  const notes = [];
  const width = Math.max(header.length, ...rows.map((row) => row.length));
  const columns = Array.from({ length: width }, (_, i) => {
    const label = (header[i] ?? "").trim();
    return { label, name: fieldName(label, i), cells: rows.map((row) => (row[i] ?? "").trim()) };
  }).filter(({ label, cells }) => label || cells.some(Boolean));
  const names = columns.map(({ name }) => name);
  const repeated = names.find((name, i) => names.indexOf(name) !== i);
  if (repeated) throw new Error(`${filename} has more than one column named "${repeated}"`);

  const filled = columns.map(({ cells }) => cells.filter(Boolean));
  const all = filled.flat();
  const parts = all.map((cell) => DATE.exec(cell)).filter(Boolean);
  const [dayFirst, monthFirst] = [parts.some(([, first]) => Number(first) > 12), parts.some(([, , second]) => Number(second) > 12)];
  const order = dates ?? (dayFirst === monthFirst ? undefined : dayFirst ? "dmy" : "mdy");
  if (parts.length && !order) notes.push("Dates such as 03/04/2026 can be read in two ways, so they stay as text. Say which one it is: dmy or mdy.");

  const only = (cells, decimal) => cells.some((cell) => toNumber(cell, decimal) !== null && toNumber(cell, decimal === "," ? "." : ",") === null);
  const fits = (cells, decimal) => cells.length > 0 && cells.every((cell) => toNumber(cell, decimal) !== null);
  const evidence = [",", "."].filter((decimal) => filled.some((cells) => fits(cells, decimal) && only(cells, decimal)));
  const usual = evidence.length === 1 ? evidence[0] : delimiter === ";" ? "," : ".";

  let currency;
  const fields = {};
  for (const [i, { name, label }] of columns.entries()) {
    const cells = filled[i];
    const decimal = fits(cells, usual) ? usual : [",", "."].find((other) => fits(cells, other));
    let convert = (cell) => cell;
    let field = { type: "text" };
    if (cells.length && cells.every((cell) => toDay(cell, order) !== null)) {
      field = { type: "date" };
      convert = (cell) => toDay(cell, order);
    } else if (decimal) {
      const symbol = cells.map((cell) => cell.match(/R\$|\p{Sc}/u)?.[0]).find(Boolean);
      if (symbol) currency ??= CURRENCY[symbol];
      field = { type: "number", ...(symbol ? { format: "currency" } : {}) };
      convert = (cell) => toNumber(cell, decimal);
      if (evidence.length !== 1 && cells.some((cell) => toNumber(cell, ",") !== toNumber(cell, "."))) notes.push(`"${label}" has numbers such as ${cells.find((cell) => toNumber(cell, ",") !== toNumber(cell, "."))}. They were read with "${decimal}" as the decimal mark. Check them.`);
    } else {
      const values = [...new Set(cells)];
      if (values.length >= 2 && values.length <= 12 && cells.length >= values.length * 2 && values.every((value) => value.length <= 40)) field.options = values.sort();
    }
    fields[name] = { ...field, ...(label && label !== name ? { label } : {}) };
    columns[i].cells = columns[i].cells.map((cell) => (cell ? convert(cell) : ""));
  }

  const id = /^[a-z]/.test(slug(filename.replace(/\.[^.]*$/, ""))) ? slug(filename.replace(/\.[^.]*$/, "")) : `data-${slug(filename.replace(/\.[^.]*$/, ""))}`;
  const file = `${id}.csv`;
  return { id, file, source: { file, fields }, text: `${Papa.unparse([names, ...rows.map((_, row) => columns.map(({ cells }) => cells[row]))], { newline: "\n" })}\n`, rows: rows.length, currency, notes };
}
