import { useLocale } from "@/lib/locale";
import { Form, type FormField, type FormValues } from "@/ui/form/form";

export interface SettingsGroupProps {
  title: string;
  description?: string;
  fields: FormField[];
  value: FormValues;
  onSave: (values: FormValues) => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
}

/** Each group saves on its own, so an error in one does not hold the others. */
export function SettingsGroup({ title, description, fields, value, onSave, onDirtyChange }: SettingsGroupProps) {
  const { t } = useLocale();
  return (
    <section aria-label={title} className="grid gap-4 rounded-lg panel p-4 md:grid-cols-[1fr_2fr] md:gap-8 md:p-6">
      <div>
        <h2 className="font-semibold text-foreground">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <Form fields={fields} value={value} onSubmit={onSave} submitLabel={t("save")} doneLabel={t("saved")} onDirtyChange={onDirtyChange} />
    </section>
  );
}
