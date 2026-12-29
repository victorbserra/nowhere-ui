import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Buttons that belong together, joined. To choose one option, use a toggle-group. */
export function ButtonGroup({ label, vertical, children }: { label: string; vertical?: boolean; children: ReactNode }) {
  return <div role="group" aria-label={label} className={cn("inline-flex w-fit *:rounded-none *:shadow-none *:focus-visible:z-10 *:hover:z-10", vertical ? "flex-col *:not-first:-mt-px *:first:rounded-t-md *:last:rounded-b-md" : "*:not-first:-ms-px *:first:rounded-s-md *:last:rounded-e-md")}>{children}</div>;
}
