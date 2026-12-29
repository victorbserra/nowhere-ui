import { ArrowsHorizontalIcon } from "@phosphor-icons/react";
import { NumberField } from "@base-ui/react/number-field";
import { useId } from "react";
import { useLocale, type NumberFormat } from "@/lib/locale";
import type { FieldControl } from "@/ui/field/field";

export interface AmountInputProps extends Partial<FieldControl> {
  label: string;
  /** `null` is empty, and it is not the same as zero. A percentage of 12% is 0.12. */
  value: number | null;
  onValueChange: (value: number | null) => void;
  format?: NumberFormat;
  min?: number;
  max?: number;
  /** What an arrow changes. With Shift it is ten times more. */
  step?: number;
  /** Decimals that can be typed. */
  decimals?: number;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}

/** Money, percentages and long numbers, written the way the language does. Drag the label sideways to change it. */
export function AmountInput({ label, value, onValueChange, format = "number", min, max, step = format === "percent" ? 0.01 : 1, decimals = 2, name, required, disabled, id, ...control }: AmountInputProps) {
  const own = useId();
  const { locale, currency } = useLocale();
  const shape: Intl.NumberFormatOptions = { ...(format === "currency" ? { style: "currency", currency } : format === "percent" ? { style: "percent" } : {}), ...(format === "currency" ? {} : { maximumFractionDigits: decimals }) };
  return (
    <NumberField.Root id={id ?? own} value={value} onValueChange={onValueChange} locale={locale} format={shape} min={min} max={max} step={step} largeStep={step * 10} smallStep={step / 10} name={name} required={required} disabled={disabled} className="flex flex-col gap-1.5">
      <NumberField.ScrubArea className="w-fit cursor-ew-resize select-none">
        <label htmlFor={id ?? own} className="cursor-ew-resize text-xs font-medium text-foreground">{label}</label>
        <NumberField.ScrubAreaCursor className="text-foreground [&_svg]:size-5"><ArrowsHorizontalIcon aria-hidden weight="bold" /></NumberField.ScrubAreaCursor>
      </NumberField.ScrubArea>
      <NumberField.Input {...control} className="h-10 w-full rounded-md border border-input bg-card px-3 text-end text-sm text-foreground tabular-nums transition-shadow outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/25 disabled:opacity-50 aria-invalid:border-danger" />
    </NumberField.Root>
  );
}
