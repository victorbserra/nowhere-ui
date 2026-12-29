import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { aligns, type Align } from "@/lib/look";

const ratios = { "1:1": "@3xl:grid-cols-2", "2:1": "@3xl:grid-cols-[2fr_1fr]", "1:2": "@3xl:grid-cols-[1fr_2fr]", "3:2": "@3xl:grid-cols-[3fr_2fr]", "2:3": "@3xl:grid-cols-[2fr_3fr]" };

/** Two sides. In a narrow place, the second goes below. */
export function Split({ ratio = "1:1", align = "center", start, end }: { ratio?: keyof typeof ratios; align?: Align; start?: ReactNode; end?: ReactNode }) {
  return <div className="@container min-w-0"><div className={cn("grid gap-8 @3xl:gap-12", ratios[ratio], aligns[align])}><div className="min-w-0">{start}</div><div className="min-w-0">{end}</div></div></div>;
}
