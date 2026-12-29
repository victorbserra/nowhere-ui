import { CircleNotchIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

const sizes = { small: "text-xs [&_svg]:size-3.5", normal: "text-sm [&_svg]:size-4", large: "text-base [&_svg]:size-7" };

export interface SpinnerProps {
  label?: string;
  size?: keyof typeof sizes;
  look?: "circle" | "dots";
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
}

/** Something short is being done. For content that is loading, use a skeleton. */
export function Spinner({ label, size = "normal", look = "circle", hideLabel }: SpinnerProps) {
  const { t } = useLocale();
  return (
    <span role="status" className={cn("inline-flex items-center gap-2 text-muted-foreground", sizes[size])}>
      {look === "circle" ? <CircleNotchIcon aria-hidden className="animate-spin text-primary" /> : <span aria-hidden className="flex gap-1 text-primary">{[0, 150, 300].map((wait) => <span key={wait} className="size-1.5 animate-bounce rounded-full bg-current" style={{ animationDelay: `${wait}ms` }} />)}</span>}
      <span className={cn(hideLabel && "sr-only")}>{label ?? t("loading")}</span>
    </span>
  );
}
