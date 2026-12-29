import { useEffect, useMemo, useRef, useState } from "react";
import type { DataRow } from "@/lib/data";
import { checkRows, decodeText, localFormat, matchColumns, readTable, type ImportChange, type ImportField, type ImportTable } from "@/lib/import";
import { useLocale } from "@/lib/locale";
import { Alert } from "@/ui/alert/alert";
import { Button } from "@/ui/button/button";
import { Field } from "@/ui/field/field";
import { FileUpload } from "@/ui/file-upload/file-upload";
import { Select } from "@/ui/select/select";
import { Stepper } from "@/ui/stepper/stepper";
import { Table, type TableColumn } from "@/ui/table/table";

export interface ImportDataProps {
  /** Define this list outside the component. */
  fields: ImportField[];
  /** Records that exist now. */
  rows: DataRow[];
  /** Field that tells whether a record already exists. Without it, every row is added. */
  match?: string;
  /** Receives all changes at once. It must save all of them or none. */
  onImport: (changes: ImportChange[]) => Promise<unknown>;
  /** Where the records can be seen afterwards. */
  listHref?: string;
}

const SAMPLE = 5;
const MAX_PROBLEMS = 20;

export function ImportData({ fields, rows, match, onImport, listHref }: ImportDataProps) {
  const { t, locale, formatNumber } = useLocale();
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<{ name: string; table: ImportTable } | null>(null);
  const [unreadable, setUnreadable] = useState(false);
  const [columns, setColumns] = useState<Record<string, number>>({});
  const [format, setFormat] = useState(() => localFormat(locale));
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState<{ added: number; updated: number; skipped: number } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else heading.current?.focus();
  }, [step]);

  const result = useMemo(() => (step === 2 && file ? checkRows(file.table, fields, columns, format, rows, match) : null), [step, file, fields, columns, format, rows, match]);
  const used = fields.filter(({ id }) => columns[id] >= 0);
  const missing = fields.filter(({ id, required }) => required && !(columns[id] >= 0));
  const names = [t("importFile"), t("importColumns"), t("importCheck")];

  async function read(chosen: File) {
    const table = readTable(decodeText(new Uint8Array(await chosen.arrayBuffer())));
    setUnreadable(!table);
    if (!table) return;
    setFile({ name: chosen.name, table });
    setColumns(matchColumns(fields, table.header));
    setStep(1);
  }
  async function save() {
    if (!result) return;
    setBusy(true);
    setFailure(null);
    try {
      await onImport(result.changes);
      setDone({ added: result.changes.length - result.updated, updated: result.updated, skipped: result.skipped });
      setStep(3);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  function restart() {
    setFile(null);
    setDone(null);
    setStep(0);
  }

  const sample = useMemo(() => result?.changes.slice(0, SAMPLE).map(({ rowId, values }, index) => ({ ...rows.find((row) => row.rowId === rowId), ...values, rowId: String(index) })) ?? [], [result, rows]);
  const sampleColumns = used.map(({ id, label, type }): TableColumn => ({ id, label, format: type ?? "text" }));
  const problemColumns: TableColumn[] = [{ id: "line", label: t("importRow"), format: "text" }, { id: "field", label: t("importColumn") }, { id: "value", label: t("importValue") }, { id: "reason", label: t("importProblem") }];
  const problems = result?.problems.slice(0, MAX_PROBLEMS).map(({ line, field, value, reason }, index) => ({ rowId: String(index), line: String(line), field: field.label, value, reason: t(reason, { options: field.options?.join(", ") ?? "" }) })) ?? [];

  return (
    <div className="flex flex-col gap-6">
      <Stepper steps={names} current={step} />
      <h2 ref={heading} tabIndex={-1} className="font-semibold text-foreground outline-none">{names[step] ?? t("importDone")}</h2>

      {step === 0 && <FileUpload label={t("chooseFile")} accept={[".csv"]} maxMegabytes={5} onFile={read} error={unreadable ? t("fileUnreadable") : undefined} />}

      {step === 1 && file && (
        <>
          <p className="text-sm text-muted-foreground">{t("importColumnsHelp", { file: file.name, n: formatNumber(file.table.rows.length) })}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(({ id, label, required }) => (
              <Field key={id} label={required ? `${label} *` : label}>
                {(control) => <Select {...control} value={columns[id] >= 0 ? String(columns[id]) : ""} onValueChange={(next) => setColumns({ ...columns, [id]: next === "" ? -1 : Number(next) })} options={[{ value: "", label: t("notInFile") }, ...file.table.header.map((name, index) => ({ value: String(index), label: name || `${t("importColumn")} ${index + 1}` }))]} />}
              </Field>
            ))}
            {used.some(({ type }) => type === "number") && (
              <Field label={t("decimalMark")}>{(control) => <Select {...control} value={format.decimal} onValueChange={(next) => setFormat({ ...format, decimal: next as "." | "," })} options={[{ value: ".", label: "1,234.56" }, { value: ",", label: "1.234,56" }]} />}</Field>
            )}
            {used.some(({ type }) => type === "date") && (
              <Field label={t("dateOrder")}>{(control) => <Select {...control} value={format.dates} onValueChange={(next) => setFormat({ ...format, dates: next as "dmy" | "mdy" })} options={[{ value: "dmy", label: "31/12/2026" }, { value: "mdy", label: "12/31/2026" }]} />}</Field>
            )}
          </div>
          {missing.length > 0 && <Alert tone="warning" title={t("importMissing", { fields: missing.map(({ label }) => label).join(", ") })} />}
          <div className="flex flex-wrap gap-2">
            <Button tone="primary" disabled={missing.length > 0 || !used.length} onClick={() => setStep(2)}>{t("continue")}</Button>
            <Button onClick={restart}>{t("back")}</Button>
          </div>
        </>
      )}

      {step === 2 && result && (
        <>
          <p className="text-sm text-foreground">{t("importSummary", { added: formatNumber(result.changes.length - result.updated), updated: formatNumber(result.updated), skipped: formatNumber(result.skipped) })}</p>
          {problems.length > 0 && (
            <section className="flex flex-col gap-2">
              <Alert tone="warning" title={t("importSkipped", { n: formatNumber(result.skipped) })}>{result.problems.length > MAX_PROBLEMS && t("showingFirst", { n: MAX_PROBLEMS, total: formatNumber(result.problems.length) })}</Alert>
              <Table label={t("importProblem")} columns={problemColumns} rows={problems} getRowId={(row) => row.rowId as string} />
            </section>
          )}
          {sample.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-foreground">{t("importSample")}</h3>
              <Table label={t("importSample")} columns={sampleColumns} rows={sample} getRowId={(row) => row.rowId as string} />
            </section>
          )}
          {failure !== null && <Alert tone="danger" title={t("submitError")}>{failure}</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button tone="primary" loading={busy} disabled={!result.changes.length} onClick={save}>{t("importSave", { n: formatNumber(result.changes.length) })}</Button>
            <Button disabled={busy} onClick={() => setStep(1)}>{t("back")}</Button>
          </div>
        </>
      )}

      {done && (
        <Alert tone="success" title={t("importSaved")} action={<div className="flex flex-wrap gap-2">{listHref && <Button asChild size="sm"><a href={listHref}>{t("seeRecords")}</a></Button>}<Button size="sm" onClick={restart}>{t("importAnother")}</Button></div>}>
          {t("importSummary", { added: formatNumber(done.added), updated: formatNumber(done.updated), skipped: formatNumber(done.skipped) })}
        </Alert>
      )}
    </div>
  );
}
