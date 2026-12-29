import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { aligns, gaps, type Align, type Gap } from "@/lib/look";

const spread = { start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between" };

/** Side by side, going to the next line when there is no room. */
export function Row({ gap = "normal", align = "center", justify = "start", children }: { gap?: Gap; align?: Align; justify?: keyof typeof spread; children?: ReactNode }) {
  return <div className={cn("flex min-w-0 flex-wrap", gaps[gap], aligns[align], spread[justify])}>{children}</div>;
}
