import { useId, useRef } from "react";
import { request } from "@/lib/api";
import { useLocale } from "@/lib/locale";
import { Form, type FormField } from "@/ui/form/form";

export interface SendFormProps {
  /** Define this list outside the component. */
  fields: FormField[];
  /** Address of your server that receives the answers as JSON. */
  endpoint: string;
  submitLabel?: string;
  doneLabel?: string;
}

/** Sends what people write to your server. The same message sent twice has the same Idempotency-Key, so the server can ignore the second. */
export function SendForm({ fields, endpoint, submitLabel, doneLabel }: SendFormProps) {
  const { t } = useLocale();
  const id = useId();
  const sent = useRef<{ body: string; key: string }>(undefined);
  async function send(values: Record<string, unknown>) {
    const body = JSON.stringify(values);
    if (sent.current?.body !== body) sent.current = { body, key: `${Date.now()}${id}${Math.random().toString(36).slice(2)}` };
    await request(endpoint, { method: "POST", body: values, headers: { "Idempotency-Key": sent.current.key.replace(/[^\w]/g, "") } });
  }
  return <Form fields={fields} onSubmit={send} submitLabel={submitLabel ?? t("send")} doneLabel={doneLabel ?? t("messageSent")} />;
}
