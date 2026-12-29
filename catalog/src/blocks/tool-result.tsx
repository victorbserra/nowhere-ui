import { X } from "@phosphor-icons/react";
import { useMemo } from "react";
import type { Entry } from "@/lib/agent";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Card } from "@/ui/card/card";
import { Table, type RowRecord, type TableColumn } from "@/ui/table/table";
import { prettyJson } from "@/ui/tool-call/tool-call";

export interface ToolResultProps {
  title: string;
  /** The tool call to show. */
  entry: Entry;
  onClose: () => void;
}

/** Rows, when the result is a list of flat objects. */
function toRows(text: string): RowRecord[] | null {
  try {
    const value: unknown = JSON.parse(text);
    const flat = (row: unknown): row is RowRecord => typeof row === "object" && row !== null && !Array.isArray(row) && Object.values(row).every((cell) => typeof cell !== "object" || cell === null);
    return Array.isArray(value) && value.length > 0 && value.every(flat) ? value.map((row, index) => ({ ...row, "#": index })) : null;
  } catch {
    return null;
  }
}

/** A list becomes a table. Anything else is shown as it came. */
export function ToolResult({ title, entry, onClose }: ToolResultProps) {
  const { t } = useLocale();
  const result = entry.kind === "tool" ? entry.result ?? "" : "";
  const rows = useMemo(() => toRows(result), [result]);
  const columns = useMemo(() => [...new Set(rows?.flatMap(Object.keys))].filter((id) => id !== "#").map((id): TableColumn => ({ id, label: id.replace(/_/g, " "), format: rows!.every((row) => row[id] == null || typeof row[id] === "number") ? "number" : "text" })), [rows]);
  return (
    <Card title={title} description={entry.kind === "tool" ? entry.name.replace(/_/g, " ") : undefined} actions={<Button tone="quiet" size="icon" className="-my-2" aria-label={t("close")} onClick={onClose}><X aria-hidden /></Button>}>
      {rows ? <Table label={title} columns={columns} rows={rows} getRowId={(row) => String(row["#"])} /> : <pre tabIndex={0} className="max-h-[60dvh] overflow-auto text-xs break-words whitespace-pre-wrap text-foreground">{prettyJson(result) || "–"}</pre>}
    </Card>
  );
}
