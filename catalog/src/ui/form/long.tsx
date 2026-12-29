import type { FormControl } from "@/ui/form/form";
import { Textarea } from "@/ui/textarea/textarea";

/** Text with more than one line. */
export const long: FormControl = ({ field, control, value, onChange }) => <Textarea {...control} name={field.id} required={field.required} value={String(value)} onChange={(event) => onChange(event.target.value)} />;
