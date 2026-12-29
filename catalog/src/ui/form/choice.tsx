import type { FormControl } from "@/ui/form/form";
import { useLocale } from "@/lib/locale";
import { Select } from "@/ui/select/select";

/** One of `options`. A saved value that is no longer an option stays available. */
export const choice: FormControl = function Choice({ field, control, value, onChange }) {
  const { t } = useLocale();
  const options = [...new Set([...(field.options ?? []), String(value)])].filter(Boolean);
  return <Select {...control} value={String(value)} onValueChange={onChange} options={[{ value: "", label: t("choose") }, ...options.map((option) => ({ value: option, label: option }))]} />;
};
