import { Slider as Radix } from "radix-ui";
import { useLocale, type NumberFormat } from "@/lib/locale";

export interface RangeProps {
  label: string;
  value: [number, number];
  onValueChange: (value: [number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: NumberFormat;
}

/** From here to there: prices, sizes, years. */
export function Range({ label, value, onValueChange, min = 0, max = 100, step = 1, format }: RangeProps) {
  const { t, formatNumber } = useLocale();
  const thumb = "block size-5 rounded-full border-2 border-primary bg-card shadow-(--lift) transition-[scale] hover:scale-110";
  return (
    <div className="text-sm">
      <div className="mb-2 flex justify-between gap-4"><span className="text-foreground">{label}</span><span className="text-muted-foreground tabular-nums">{value.map((one) => formatNumber(one, format)).join(" – ")}</span></div>
      <Radix.Root value={value} onValueChange={([from, to]) => onValueChange([from, to])} min={min} max={max} step={step} className="relative flex h-6 w-full touch-none items-center">
        <Radix.Track className="relative h-1.5 flex-1 rounded-full bg-subtle"><Radix.Range className="absolute h-full rounded-full bg-primary" /></Radix.Track>
        <Radix.Thumb aria-label={`${label}: ${t("from")}`} className={thumb} />
        <Radix.Thumb aria-label={`${label}: ${t("to")}`} className={thumb} />
      </Radix.Root>
    </div>
  );
}
