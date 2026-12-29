import { useState } from "react";
import { request } from "@/lib/api";
import { useLocale } from "@/lib/locale";
import { Alert } from "@/ui/alert/alert";
import { CopyButton } from "@/ui/copy-button/copy-button";
import { Form, type FormField, type FormValues } from "@/ui/form/form";

export interface AskFormProps {
  /** Define this list outside the component. */
  fields: FormField[];
  /** Address of your server that receives the fields as JSON, and answers with JSON. */
  endpoint: string;
  /** The field of the answer that has the text to show. */
  answer: string;
  /** What people must know before they trust the answer. It goes along when they copy it. */
  note?: string;
  submitLabel?: string;
}

/** Sends what people write, and shows the text your server answers. For one question and one answer: a talk needs a conversation. */
export function AskForm({ fields, endpoint, answer, note, submitLabel }: AskFormProps) {
  const { t } = useLocale();
  const [result, setResult] = useState("");
  async function ask(values: FormValues) {
    // An old answer beside a new question would be read as its answer.
    setResult("");
    // An AI can take long to write.
    const said = await request<Record<string, unknown> | null>(endpoint, { method: "POST", body: values, timeout: 120_000 });
    const text = said?.[answer];
    if (typeof text !== "string" || !text.trim()) throw new Error(t("noAnswer"));
    setResult(text);
  }
  return (
    <div className="flex flex-col gap-6">
      <Form fields={fields} onSubmit={ask} submitLabel={submitLabel ?? t("send")} />
      <div aria-live="polite" className="empty:hidden">
        {result && (
          <div className="flex flex-col items-start gap-4 panel p-5">
            {note && <Alert tone="warning" title={note} />}
            <p className="max-w-full break-words whitespace-pre-wrap">{result}</p>
            <CopyButton text={note ? `${result}\n\n${note}` : result} />
          </div>
        )}
      </div>
    </div>
  );
}
