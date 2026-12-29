import { Progress as Radix } from "radix-ui";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

const tones = { primary: "text-primary", success: "text-success", warning: "text-warning", danger: "text-danger" };
const sizes = { small: "h-1", normal: "h-2", large: "h-4" };

export interface ProgressProps {
  label: string;
  /** From 0 to 100. Without it, shows that something is going on, but not how much. */
  value?: number;
  look?: "bar" | "ring";
  tone?: keyof typeof tones;
  size?: keyof typeof sizes;
}

/** How much is done. */
export function Progress({ label, value, look = "bar", tone = "primary", size = "normal" }: ProgressProps) {
  const { formatNumber } = useLocale();
  const now = value === undefined ? null : Math.min(100, Math.max(0, value));
  const shown = now === null ? "" : formatNumber(now / 100, "percent");
  if (look === "ring") {
    const width = { small: 2, normal: 3, large: 4 }[size];
    return (
      <div className="flex items-center gap-4 text-sm">
        <Radix.Root value={now} aria-label={label} className={cn("relative grid size-20 shrink-0 place-items-center", tones[tone])}>
          <svg aria-hidden viewBox="0 0 36 36" className={cn("absolute inset-0 -rotate-90", now === null && "animate-spin")}>
            <circle cx="18" cy="18" r="16" fill="none" strokeWidth={width} className="stroke-subtle" />
            <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" pathLength={100} strokeDasharray={`${now ?? 25} 100`} className={cn("transition-[stroke-dasharray] duration-500", now === 0 && "opacity-0")} />
          </svg>
          <span aria-hidden className="font-semibold text-foreground tabular-nums">{shown}</span>
        </Radix.Root>
        <span aria-hidden className="text-foreground">{label}</span>
      </div>
    );
  }
  return (
    <div className="text-sm">
      <div aria-hidden className="mb-2 flex justify-between gap-4"><span className="text-foreground">{label}</span><span className="text-muted-foreground tabular-nums">{shown}</span></div>
      <Radix.Root value={now} aria-label={label} className={cn("overflow-hidden rounded-full bg-subtle", sizes[size], tones[tone])}><Radix.Indicator className={cn("h-full origin-left rounded-full bg-current transition-transform duration-500 rtl:origin-right", now === null && "animate-pulse")} style={{ transform: `scaleX(${(now ?? 100) / 100})` }} /></Radix.Root>
    </div>
  );
}
