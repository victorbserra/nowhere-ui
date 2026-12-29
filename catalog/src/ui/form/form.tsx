import { useEffect, useRef, useState, type ComponentType, type ReactNode, type SubmitEvent } from "react";
import { useLocale } from "@/lib/locale";
import { Alert } from "@/ui/alert/alert";
import { Button } from "@/ui/button/button";
import { Field, type FieldControl } from "@/ui/field/field";
import { Input } from "@/ui/input/input";

export type FormValue = string | number | boolean | null;
export type FormValues = Record<string, FormValue>;

export interface FormControlProps {
  field: FormField;
  /** Attributes that tie the control to its label, help and error. */
  control: FieldControl;
  value: string | boolean;
  onChange: (value: string | boolean) => void;
}

/** A control is a module: import `choice`, `date`, `long` or `toggle` and set it on the field. */
export type FormControl = ComponentType<FormControlProps>;

export interface FormField {
  id: string;
  label: string;
  /** Default: "text". Dates are "YYYY-MM-DD" text. */
  type?: "text" | "number" | "date" | "boolean";
  /** Kind of text. The browser picks the keyboard and checks email and url. */
  input?: "email" | "password" | "tel" | "url";
  autoComplete?: string;
  required?: boolean;
  help?: string;
  /** What it starts with, when `value` of the form does not have this field. */
  value?: FormValue;
  /** For the `choice` control. */
  options?: string[];
  /** Default: a one-line input. */
  control?: FormControl;
}

export interface FormProps {
  /** Define this list outside the component. */
  fields: FormField[];
  /** Saved values. When one changes from outside, its field follows, unless the person already changed it. */
  value?: FormValues;
  /** Keeps what is typed even if `value` changes: the change was refused, and the person may want to correct it. */
  hold?: boolean;
  /** Empty fields arrive as `null`. When it fails, the message of the error is shown and nothing typed is lost. */
  onSubmit: (values: FormValues) => void | Promise<void>;
  submitLabel: string;
  /** Shown after it worked, until the next change. */
  doneLabel?: string;
  /** Tells whether there is something typed that was not saved. */
  onDirtyChange?: (dirty: boolean) => void;
  /** More buttons, after the main one. */
  actions?: ReactNode;
}

type Draft = Record<string, string | boolean>;
const toDraft = (fields: FormField[], value: FormValues = {}): Draft =>
  Object.fromEntries(fields.map(({ id, type, value: first }) => {
    const start = id in value ? value[id] : first;
    return [id, type === "boolean" ? start === true : String(start ?? "")];
  }));

const OneLine: FormControl = ({ field, control, value, onChange }) => (
  <Input {...control} name={field.id} type={field.type === "number" ? "number" : field.input ?? "text"} step="any" required={field.required} autoComplete={field.autoComplete} value={String(value)} onChange={(event) => onChange(event.target.value)} />
);

export function Form({ fields, value, hold, onSubmit, submitLabel, doneLabel, onDirtyChange, actions }: FormProps) {
  const { t } = useLocale();
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(() => toDraft(fields, value));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const [failure, setFailure] = useState<string | null>(null);
  const saved = toDraft(fields, value);
  const [seen, setSeen] = useState(saved);
  // Without this, saving would undo what somebody else changed while the form was open.
  if (!hold && fields.some(({ id }) => saved[id] !== seen[id])) {
    setSeen(saved);
    setDraft((current) => Object.fromEntries(fields.map(({ id }) => [id, current[id] === seen[id] ? saved[id] : current[id]])));
  }
  const dirty = fields.some(({ id }) => draft[id] !== saved[id]);

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty]);
  useEffect(() => { form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(); }, [errors]);

  function problem(field: FormField) {
    const element = form.current?.elements.namedItem(field.id);
    const validity = element instanceof HTMLInputElement ? element.validity : undefined;
    // The browser hands over an empty text when what was typed is not a number.
    if (validity?.badInput) return t("invalidNumber");
    if (field.required && field.type !== "boolean" && !String(draft[field.id]).trim()) return t("required");
    if (validity?.typeMismatch) return t(field.input === "email" ? "invalidEmail" : "invalidUrl");
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = Object.fromEntries(fields.flatMap((field) => { const message = problem(field); return message ? [[field.id, message]] : []; }));
    setErrors(found);
    if (Object.keys(found).length) return;
    const values = Object.fromEntries(fields.map(({ id, type, input }) => {
      const current = draft[id];
      if (typeof current === "boolean") return [id, current];
      const text = input === "password" ? current : current.trim();
      return [id, text === "" ? null : type === "number" ? Number(text) : text];
    }));
    setStatus("busy");
    setFailure(null);
    try {
      await onSubmit(values);
      setDraft(toDraft(fields, values));
      setStatus("done");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
      setStatus("idle");
    }
  }

  return (
    <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-4">
      {fields.map((field) => {
        const Control = field.control ?? OneLine;
        return (
          <Field key={field.id} label={field.required ? `${field.label} *` : field.label} help={field.help} error={errors[field.id]}>
            {(control) => <Control field={field} control={control} value={draft[field.id]} onChange={(next) => { setDraft((current) => ({ ...current, [field.id]: next })); setStatus("idle"); }} />}
          </Field>
        );
      })}
      {failure !== null && <Alert tone="danger" title={t("submitError")}>{failure}</Alert>}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" tone="primary" loading={status === "busy"}>{submitLabel}</Button>
        {actions}
        <p role="status" className="text-sm text-success">{status === "done" && doneLabel}</p>
      </div>
    </form>
  );
}
