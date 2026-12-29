import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { aligns, gaps, hug, type Align, type Gap } from "@/lib/look";

/** One thing below the other. */
export function Stack({ gap = "normal", align = "stretch", children }: { gap?: Gap; align?: Align; children?: ReactNode }) {
  return <div className={cn("flex min-w-0 flex-col", gaps[gap], aligns[align], align === "stretch" && hug)}>{children}</div>;
}
