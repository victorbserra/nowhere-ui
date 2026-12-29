import type { FormControl } from "@/ui/form/form";
import { Switch } from "@/ui/switch/switch";

/** On or off. For fields of type "boolean". */
export const toggle: FormControl = ({ control, value, onChange }) => <Switch {...control} checked={value === true} onCheckedChange={onChange} />;
