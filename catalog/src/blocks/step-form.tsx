import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/locale";
import { Alert } from "@/ui/alert/alert";
import { Button } from "@/ui/button/button";
import { Form, type FormField, type FormValues } from "@/ui/form/form";
import { Stepper } from "@/ui/stepper/stepper";

export interface StepFormProps {
  /** Define this list outside the component. Titles do not repeat. */
  steps: { title: string; fields: FormField[] }[];
  /** Receives the values of all steps, after the review. */
  onSave: (values: FormValues) => Promise<unknown>;
  onDirtyChange?: (dirty: boolean) => void;
  /** Where the records can be seen afterwards. */
  listHref?: string;
}

/** One record in steps. Nothing is saved before the review at the end. */
export function StepForm({ steps, onSave, onDirtyChange, listHref }: StepFormProps) {
  const { t, formatDate, formatNumber } = useLocale();
  const [round, setRound] = useState(0);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FormValues>({});
  const [typed, setTyped] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const review = steps.length;
  const saved = step > review;
  const dirty = !saved && Object.values(typed).some(Boolean);
  useEffect(() => {
    if (first.current) first.current = false;
    else heading.current?.focus();
  }, [step]);
  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty]);

  async function save() {
    setBusy(true);
    setFailure(null);
    try {
      await onSave(values);
      setStep(review + 1);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  function restart() {
    setValues({});
    setTyped({});
    setRound(round + 1);
    setStep(0);
  }
  function show(field: FormField) {
    const value = values[field.id];
    if (value === null || value === undefined) return "–";
    if (typeof value === "boolean") return t(value ? "yes" : "no");
    return typeof value === "number" ? formatNumber(value) : field.type === "date" ? formatDate(value) : value;
  }

  return (
    <div className="flex flex-col gap-6">
      <Stepper steps={[...steps.map(({ title }) => title), t("review")]} current={step} />
      <h2 ref={heading} tabIndex={-1} className="font-semibold text-foreground outline-none">{saved ? t("saved") : steps[step]?.title ?? t("review")}</h2>
      {/* Hidden, not removed: going back finds everything as it was typed. */}
      {!saved && steps.map(({ title, fields }, index) => (
        <div key={`${round} ${title}`} hidden={index !== step}>
          <Form fields={fields} submitLabel={t("continue")} onSubmit={(next) => { setValues((current) => ({ ...current, ...next })); setStep(index + 1); }} onDirtyChange={(isDirty) => setTyped((current) => ({ ...current, [index]: isDirty }))} actions={index > 0 && <Button onClick={() => setStep(index - 1)}>{t("back")}</Button>} />
        </div>
      ))}
      {step === review && (
        <>
          <dl className="grid gap-4 sm:grid-cols-2">
            {steps.flatMap(({ fields }) => fields).map((field) => (
              <div key={field.id} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{field.label}</dt>
                <dd className="text-sm break-words whitespace-pre-wrap text-foreground">{show(field)}</dd>
              </div>
            ))}
          </dl>
          {failure !== null && <Alert tone="danger" title={t("submitError")}>{failure}</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button tone="primary" loading={busy} onClick={save}>{t("save")}</Button>
            <Button disabled={busy} onClick={() => setStep(review - 1)}>{t("back")}</Button>
          </div>
        </>
      )}
      {saved && <Alert tone="success" title={t("recordSaved")} action={<div className="flex flex-wrap gap-2">{listHref && <Button asChild size="sm"><a href={listHref}>{t("seeRecords")}</a></Button>}<Button size="sm" onClick={restart}>{t("addAnother")}</Button></div>} />}
    </div>
  );
}
