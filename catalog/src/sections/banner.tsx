import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { surface, tones, type Tone } from "@/lib/look";

/** One line of news at the top of the page. */
export function Banner({ text, action, tone = "primary" }: { text: string; action?: ReactNode; tone?: Tone }) {
  return <div {...surface(tone)} className={cn("flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2.5 text-center text-sm", tones[tone])}><p>{text}</p>{action}</div>;
}
