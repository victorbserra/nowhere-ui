import { CalendarBlank } from "@phosphor-icons/react";
import { useState } from "react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Calendar, toDate, toDay } from "@/ui/calendar/calendar";
import type { FieldControl } from "@/ui/field/field";
import { Popover } from "@/ui/popover/popover";

export interface DatePickerProps extends Partial<FieldControl> {
  /** "YYYY-MM-DD", or an empty string. */
  value: string;
  onValueChange: (day: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
}

export function DatePicker({ value, onValueChange, min, max, disabled, ...control }: DatePickerProps) {
  const { t, formatDate } = useLocale();
  const [open, setOpen] = useState(false);
  const limits = [...(min ? [{ before: toDate(min)! }] : []), ...(max ? [{ after: toDate(max)! }] : [])];
  return (
    <Popover label={t("pickDate")} open={open} onOpenChange={setOpen} trigger={<Button {...control} disabled={disabled} className="justify-start font-normal"><CalendarBlank aria-hidden />{value ? formatDate(value) : t("pickDate")}</Button>}>
      <Calendar mode="single" autoFocus defaultMonth={toDate(value || max)} selected={toDate(value)} disabled={limits} onSelect={(date) => { onValueChange(date ? toDay(date) : ""); setOpen(false); }} />
    </Popover>
  );
}
