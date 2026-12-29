import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { hug } from "@/lib/look";

/** A blank screen: anything can go in it, in any order. */
export function Page({ children }: { children?: ReactNode }) {
  return <div className={cn("flex min-w-0 flex-col gap-6", hug)}>{children}</div>;
}
