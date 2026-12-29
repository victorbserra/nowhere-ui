import { useMemo, useState } from "react";
import { useLocale } from "@/lib/locale";
import { Form, type FormField } from "@/ui/form/form";

export interface SignUpProps {
  title: string;
  description?: string;
  /** Said below the button, such as what the person accepts. */
  note?: string;
  /** Throw an error to refuse. Do not say whether the email exists: send a message to it instead. */
  onSubmit: (account: { name: string; email: string; password: string }) => Promise<void>;
}

/** Makes an account. The person confirms the email before it works. */
export function SignUp({ title, description, note, onSubmit }: SignUpProps) {
  const { t } = useLocale();
  const [sent, setSent] = useState<string | null>(null);
  const fields = useMemo<FormField[]>(() => [
    { id: "name", label: t("name"), required: true, autoComplete: "name" },
    { id: "email", label: t("email"), input: "email", required: true, autoComplete: "username" },
    { id: "password", label: t("password"), input: "password", required: true, autoComplete: "new-password", help: t("passwordHelp", { n: 12 }) },
  ], [t]);
  return (
    <>
      <h1 className="text-xl font-semibold text-foreground">{sent ? t("checkEmail") : title}</h1>
      {sent ? <p role="status" className="mt-2 text-sm text-muted-foreground">{t("checkEmailDescription", { email: sent })}</p> : <>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        <div className="mt-6"><Form fields={fields} submitLabel={t("signUp")} onSubmit={async ({ name, email, password }) => {
          if (String(password).length < 12) throw new Error(t("passwordHelp", { n: 12 }));
          await onSubmit({ name: String(name), email: String(email), password: String(password) });
          setSent(String(email));
        }} /></div>
        {note && <p className="mt-4 text-xs text-muted-foreground">{note}</p>}
      </>}
    </>
  );
}
