import type { ComponentType } from "react";
import { useLocale, type NumberFormat } from "@/lib/locale";

export interface ChartPoint {
  label: string;
  value: number;
}

export interface PlotProps {
  data: ChartPoint[];
  /** Name of the measure, shown in the tooltip. */
  measure: string;
  format?: NumberFormat;
}

/** A chart form is a module: import `column`, `bar` or `line` and pass it as `form`. */
export type ChartForm = ComponentType<PlotProps>;

export interface ChartProps extends PlotProps {
  form: ChartForm;
}

export const axis = { stroke: "var(--border)", tick: { fill: "var(--muted-foreground)", fontSize: 11 }, tickLine: false } as const;
export const grid = { stroke: "var(--border)", strokeWidth: 1 } as const;

export function useTicks(data: ChartPoint[], format?: NumberFormat) {
  const { formatNumber } = useLocale();
  const compact = data.some(({ value }) => Math.abs(value) >= 1_000);
  return (value: number) => formatNumber(value, format, compact);
}

interface TipProps extends Omit<PlotProps, "data"> {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
}

export function ChartTip({ active, payload, measure, format }: TipProps) {
  const { formatNumber } = useLocale();
  const point = payload?.[0]?.payload as ChartPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="rounded-md panel-high px-3 py-2 text-xs">
      <p className="text-muted-foreground">{point.label}</p>
      <p className="mt-1 flex items-center gap-2"><span aria-hidden className="h-0.5 w-3 bg-primary" /><strong className="text-sm text-foreground">{formatNumber(point.value, format)}</strong><span className="text-muted-foreground">{measure}</span></p>
    </div>
  );
}

/** One measure at a time. The numbers are always reachable in the table below the plot. */
export function Chart({ form: Plot, data, measure, format }: ChartProps) {
  const { t, formatNumber } = useLocale();
  return (
    <figure className="min-w-0">
      <div className="h-64"><Plot data={data} measure={measure} format={format} /></div>
      <details className="mt-3 text-sm text-muted-foreground">
        <summary className="w-fit rounded-sm py-1">{t("showTable")}</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full">
            <thead><tr><th scope="col" className="py-1 text-start font-medium">{t("category")}</th><th scope="col" className="py-1 text-end font-medium">{measure}</th></tr></thead>
            <tbody>{data.map(({ label, value }) => <tr key={label} className="border-t border-border"><td className="py-1">{label}</td><td className="py-1 text-end tabular-nums text-foreground">{formatNumber(value, format)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
