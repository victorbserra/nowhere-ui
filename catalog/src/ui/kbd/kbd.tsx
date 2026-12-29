import type { ReactNode } from "react";

/** A key of the keyboard. */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-sm border border-border bg-subtle px-1.5 font-sans text-xs font-medium text-foreground">{children}</kbd>;
}
