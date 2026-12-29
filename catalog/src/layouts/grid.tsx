import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { aligns, columnsOf, gaps, type Align, type Columns, type Gap } from "@/lib/look";

/** Columns that fold by the width of the place they are in. */
export function Grid({ columns = 3, gap = "normal", align = "stretch", children }: { columns?: Columns; gap?: Gap; align?: Align; children?: ReactNode }) {
  return <div className="@container min-w-0"><div className={cn("grid", columnsOf[columns], gaps[gap], aligns[align])}>{children}</div></div>;
}
