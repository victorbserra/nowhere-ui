import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { surface, tones, type Tone } from "@/lib/look";

const paddings = { none: "", small: "p-3", normal: "p-5", large: "p-8 sm:p-10" };

/** A surface around anything. */
export function Box({ tone = "card", padding = "normal", children }: { tone?: Tone; padding?: keyof typeof paddings; children?: ReactNode }) {
  return <div {...surface(tone)} className={cn("min-w-0 rounded-lg", tones[tone], paddings[padding])}>{children}</div>;
}
