import type { FormControl } from "@/ui/form/form";
import { Combobox } from "@/ui/combobox/combobox";

/** One of many `options`, found by typing. */
export const search: FormControl = function Search({ field, control, value, onChange }) {
  return <Combobox {...control} aria-label={field.label} value={String(value)} onValueChange={onChange} options={(field.options ?? []).map((option) => ({ value: option, label: option }))} />;
};
