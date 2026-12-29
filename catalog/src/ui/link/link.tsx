import { ArrowRightIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Goes to another place. `arrow` is for a link that stands alone. */
export function Link({ href, arrow, children }: { href: string; arrow?: boolean; children: ReactNode }) {
  return (
    <a href={href} className={cn("rounded-sm font-medium text-primary", arrow ? "group inline-flex items-center gap-1.5 hover:underline" : "underline underline-offset-4")}>
      {children}
      {arrow && <ArrowRightIcon aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />}
    </a>
  );
}
