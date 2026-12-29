import type { FormControl } from "@/ui/form/form";
import { RadioGroup } from "@/ui/radio-group/radio-group";

/** One of `options`, with all of them in sight. */
export const radio: FormControl = function Radio({ field, control, value, onChange }) {
  return <RadioGroup {...control} aria-label={field.label} value={String(value)} onValueChange={onChange} options={(field.options ?? []).map((option) => ({ value: option, label: option }))} />;
};
