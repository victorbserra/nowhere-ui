import { ArrowDown, ArrowUp, Minus } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale, type NumberFormat } from "@/lib/locale";
import { Icon as Mark } from "@/ui/icon/icon";
import { Sparkline } from "@/ui/sparkline/sparkline";

export interface MetricProps {
  label: string;
  /** `null` when there is nothing to measure. */
  value: number | null;
  format?: NumberFormat;
  /** Same measure in the period before. Shows the change. */
  previous?: number | null;
  /** Which direction is good news. Default: "up". */
  better?: "up" | "down";
  icon?: ReactNode;
  /** The value over time, oldest first. Draws a small line. */
  trend?: number[];
  /** What you want to reach. Draws how close it is. */
  goal?: number;
}

export function Metric({ label, value, format, previous, better = "up", icon, trend, goal }: MetricProps) {
  const { t, formatNumber } = useLocale();
  // There is no percentage over zero.
  const change = value !== null && previous ? (value - previous) / Math.abs(previous) : null;
  const direction = !change ? "same" : change > 0 ? "up" : "down";
  const Icon = { up: ArrowUp, down: ArrowDown, same: Minus }[direction];
  return (
    <div className="panel relative flex min-w-0 flex-col overflow-hidden rounded-lg p-5">
      <dt className="flex items-center justify-between gap-2 text-sm text-muted-foreground">{label}{icon && <Mark icon={icon} size="small" framed />}</dt>
      <dd className="mt-2 text-3xl font-semibold tracking-tight text-foreground tabular-nums">{value === null ? "–" : formatNumber(value, format)}</dd>
      {change !== null && (
        <dd className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className={cn("inline-flex items-center gap-1 font-medium", direction !== "same" && (direction === better ? "text-success" : "text-danger"))}>
            <Icon aria-hidden weight="bold" className="size-3" />
            {change > 0 && "+"}{formatNumber(change, "percent")}
          </span>
          {t("versusPrevious")}
        </dd>
      )}
      {goal !== undefined && goal > 0 && value !== null && <dd className="mt-3 text-xs text-muted-foreground"><span aria-hidden className="mb-1.5 block h-1.5 overflow-hidden rounded-full bg-subtle"><span className="block h-full origin-left rounded-full bg-primary rtl:origin-right" style={{ transform: `scaleX(${Math.min(1, Math.max(0, value / goal))})` }} /></span>{t("goalOf", { n: formatNumber(value / goal, "percent"), goal: formatNumber(goal, format) })}</dd>}
      {trend && trend.length > 1 && <dd aria-hidden className="-mx-5 mt-4 -mb-5"><Sparkline values={trend} area /></dd>}
    </div>
  );
}
