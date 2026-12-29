import { useMemo, useState } from "react";
import { useLocale } from "@/lib/locale";
import { Form, type FormField } from "@/ui/form/form";

export interface RecoverProps {
  title: string;
  description?: string;
  /** Sends the link. Answer the same whether or not the account exists. */
  onSubmit: (email: string) => Promise<void>;
}

/** Asks for a link to choose another password. It never says whether the account exists. */
export function Recover({ title, description, onSubmit }: RecoverProps) {
  const { t } = useLocale();
  const [sent, setSent] = useState<string | null>(null);
  const fields = useMemo<FormField[]>(() => [{ id: "email", label: t("email"), input: "email", required: true, autoComplete: "username" }], [t]);
  return (
    <>
      <h1 className="text-xl font-semibold text-foreground">{sent ? t("checkEmail") : title}</h1>
      {sent ? <p role="status" className="mt-2 text-sm text-muted-foreground">{t("recoverSent", { email: sent })}</p> : <>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        <div className="mt-6"><Form fields={fields} submitLabel={t("send")} onSubmit={async ({ email }) => { await onSubmit(String(email)); setSent(String(email)); }} /></div>
      </>}
    </>
  );
}
