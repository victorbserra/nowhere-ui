import { useMemo } from "react";
import { useLocale } from "@/lib/locale";
import { Form, type FormField } from "@/ui/form/form";

export interface SignInProps {
  title: string;
  description?: string;
  /** Throw an error to refuse. Do not say whether the email exists. */
  onSubmit: (credentials: { email: string; password: string }) => Promise<void>;
}

export function SignIn({ title, description, onSubmit }: SignInProps) {
  const { t } = useLocale();
  const fields = useMemo<FormField[]>(() => [
    { id: "email", label: t("email"), input: "email", required: true, autoComplete: "username" },
    { id: "password", label: t("password"), input: "password", required: true, autoComplete: "current-password" },
  ], [t]);
  return (
    <>
      <h1 className="text-xl font-semibold text-foreground">{title}</h1>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-6"><Form fields={fields} submitLabel={t("signIn")} onSubmit={({ email, password }) => onSubmit({ email: String(email), password: String(password) })} /></div>
    </>
  );
}
