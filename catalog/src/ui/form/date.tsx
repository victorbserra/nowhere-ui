import type { FormControl } from "@/ui/form/form";
import { DatePicker } from "@/ui/date/date";

export const date: FormControl = ({ control, value, onChange }) => <DatePicker {...control} value={String(value)} onValueChange={onChange} />;
