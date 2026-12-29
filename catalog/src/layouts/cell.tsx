import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const across = { 1: "", 2: "@xl:col-span-2", 3: "@xl:col-span-2 @4xl:col-span-3", 4: "@xl:col-span-2 @4xl:col-span-4" };
const down = { 1: "", 2: "@xl:row-span-2" };

/** A place in a grid that takes more than one column or row. */
export function Cell({ columns = 1, rows = 1, children }: { columns?: keyof typeof across; rows?: keyof typeof down; children?: ReactNode }) {
  return <div className={cn("min-w-0 *:h-full", across[columns], down[rows])}>{children}</div>;
}
