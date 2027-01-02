import { handoff } from "./sketch";
import { strToU8, zipSync } from "fflate";
import { compose, validate, type Composition, type Problem } from "../../composer/compose.mjs";
import { nextSteps, type Assumed } from "../../composer/plan.mjs";
import { catalog, type Spec } from "./catalog";

/** What is being made. The text of nowhere.json is the only state: the options and the editor both change it. */
export interface Project {
  text: string;
  sketch?: boolean;
  draftId?: string;
  tracking?: Record<string,string>;
  /** What it was at the beginning, so a screen that was turned off can come back. */
  base: Spec;
  /** An example keeps its invented records. A project of the person never gets them. */
  example?: boolean;
  /** CSV files of the person, by name. */
  data: Record<string, string>;
  assumed: Assumed[];
}
export const written = (spec: Spec) => JSON.stringify(spec, null, 2);

export function read(text: string, { example, data }: Pick<Project, "example" | "data">): { spec?: Spec; result?: Composition; problems: Problem[] } {
  let spec: Spec;
  try { spec = JSON.parse(text); } catch (error) { return { problems: [{ path: "nowhere.json", message: (error as Error).message }] }; }
  const problems = validate(spec, catalog);
  if (problems.length) return { problems };
  const result = compose(spec, catalog, { samples: Boolean(example) });
  const files = { ...result.files, ...result.once };
  for (const [name, content] of Object.entries(data)) if (`public/data/${name}` in files) files[`public/data/${name}`] = content;
  return { spec, result: { ...result, files }, problems };
}

const quoted = (value: string) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
const DAY = 86_400_000;
/** Rows that only the preview shows, always the same ones. */
export function sampleRows(fields: Record<string, { type: string; label?: string; options?: string[]; format?: string; input?: string }>, count = 24) {
  const cell = (key: string, { type, label = key, options, format, input }: (typeof fields)[string], row: number, column: number) => {
    const turn = (row * 7 + column * 3) % 24;
    if (options?.length) return options[(row + column) % options.length];
    if (type === "date") return new Date(Date.UTC(2026, 0, 5) + (row * 11 + column) * DAY).toISOString().slice(0, 10);
    if (type === "number") return String(format === "percent" ? (turn + 1) / 100 : format === "currency" ? (turn + 1) * 45 : turn + 1);
    if (input === "email") return `sample${row + 1}@example.com`;
    if (input === "tel") return `555 01${String(row).padStart(2, "0")}`;
    if (input === "url") return `https://example.com/${row + 1}`;
    return `${label} ${row + 1}`;
  };
  const columns = Object.entries(fields);
  return `${[columns.map(([key]) => key), ...Array.from({ length: count }, (_, row) => columns.map(([key, field], column) => cell(key, field, row, column)))].map((row) => row.map(quoted).join(",")).join("\n")}\n`;
}

/** The same files, with something to look at where the data of the person is still empty. */
export function forPreview(spec: Spec, files: Record<string, string>) {
  const invented: Record<string, string> = {};
  for (const { file, fields } of Object.values(spec.data ?? {}) as { file?: string; fields: Parameters<typeof sampleRows>[0] }[]) {
    if (file && files[`public/data/${file}`]?.trim().split("\n").length === 1) invented[`public/data/${file}`] = sampleRows(fields);
  }
  return { files: { ...files, ...invented }, invented: Object.keys(invented).length > 0 };
}

/** Everything that goes in the zip, with what is still open for the AI that goes on from here. */
export const packed = (spec: Spec, files: Record<string, string>, assumed: Assumed[]): Record<string, string> => ({ ...files, "AI-BRIEF.md": handoff(spec, files), "NEXT-STEPS.md": nextSteps({ spec, assumed }, catalog) });

export function download(files: Record<string, string>, assets:Record<string,Uint8Array>={}) {
  const { name } = JSON.parse(files["package.json"] ?? "{}") as { name?: string };
  const url = URL.createObjectURL(new Blob([zipSync({...Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])), ...assets}) as BlobPart], { type: "application/zip" }));
  Object.assign(document.createElement("a"), { href: url, download: `${name ?? "nowhere-ui"}.zip` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Keep unversioned drafts from previous releases accessible. */
const DRAFT = "nowhere-ui:draft";
const keyOf = (id?: string) => id ? DRAFT + ":" + id : DRAFT;
export function saveDraft(project: Project) {
  try { localStorage.setItem(keyOf(project.draftId), JSON.stringify({ ...project, savedAt: Date.now() })); return true; } catch { return false; }
}
export function readDraft(id?: string): Project | undefined {
  try {
    const draft = JSON.parse(localStorage.getItem(keyOf(id)) ?? "null") as Project | null;
    return draft && read(written(draft.base), draft).spec && typeof draft.text === "string" ? { ...draft, draftId: id } : undefined;
  } catch { return undefined; }
}
export function drafts() {
  try {
    return Object.keys(localStorage).filter(k => k === DRAFT || k.startsWith(DRAFT + ":")).flatMap(key => {
      try {
        const { text, savedAt = 0, base } = JSON.parse(localStorage.getItem(key)!);
        if (!base?.name || typeof text !== "string") return [];
        let name = String(base.name);
        try { name = String(JSON.parse(text).name || name); } catch { /* still editing */ }
        return [{ id: key.slice(DRAFT.length + 1), name, savedAt: Number(savedAt) }];
      } catch { return []; }
    }).sort((a, b) => b.savedAt - a.savedAt);
  } catch { return []; }
}
export function deleteDraft(id?: string) { try { localStorage.removeItem(keyOf(id)); } catch { /* Storage is off, so there is nothing to delete. */ } }
