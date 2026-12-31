import { parseDate, parseTime } from "@internationalized/date";
import { DateField as AriaDate, DateInput, DateSegment, I18nProvider, TimeField } from "react-aria-components";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

export interface DateFieldProps {
  label: string;
  /** `date` is "YYYY-MM-DD" and `time` is "HH:MM" of 24 hours. Empty when it is not complete. */
  kind?: "date" | "time";
  value?: string;
  onValueChange?: (value: string) => void;
  min?: string;
  max?: string;
  size?: "small" | "normal";
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

const input = "inline-flex w-fit items-center rounded-md border border-input bg-card px-3 text-foreground tabular-nums data-disabled:opacity-50 data-focus-within:border-primary data-focus-within:ring-3 data-focus-within:ring-primary/25 data-invalid:border-danger";

/** A day or a time typed part by part, in the order of the language. For birthdays and other days far away: a calendar is slow there. */
export function DateField({ label, kind = "date", value, onValueChange, min, max, size = "normal", required, readOnly, disabled, ...rest }: DateFieldProps) {
  const { locale } = useLocale();
  const common = { "aria-label": label, "aria-describedby": rest["aria-describedby"], isInvalid: rest["aria-invalid"] || undefined, isRequired: required, isReadOnly: readOnly, isDisabled: disabled };
  const parts = <DateInput className={cn(input, size === "small" ? "h-8 text-xs" : "h-10 text-sm")}>{(segment) => <DateSegment segment={segment} className="rounded-xs px-px outline-none data-focused:bg-primary data-focused:text-primary-foreground data-placeholder:text-muted-foreground data-placeholder:data-focused:text-primary-foreground" />}</DateInput>;
  return (
    <I18nProvider locale={locale}>
      {kind === "date"
        ? <AriaDate {...common} value={value === undefined ? undefined : value ? parseDate(value) : null} minValue={min ? parseDate(min) : undefined} maxValue={max ? parseDate(max) : undefined} onChange={(day) => onValueChange?.(day?.toString() ?? "")}>{parts}</AriaDate>
        : <TimeField {...common} value={value === undefined ? undefined : value ? parseTime(value) : null} minValue={min ? parseTime(min) : undefined} maxValue={max ? parseTime(max) : undefined} onChange={(time) => onValueChange?.(time?.toString().slice(0, 5) ?? "")}>{parts}</TimeField>}
    </I18nProvider>
  );
}
