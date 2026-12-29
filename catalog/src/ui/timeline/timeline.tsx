import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TimelineProps {
  items: { when: string; title: string; text?: string; icon?: ReactNode; /** Has not happened yet. */ next?: boolean }[];
}

/** What happened, or will happen, in order. */
export function Timeline({ items }: TimelineProps) {
  return (
    <ol>
      {items.map(({ when, title, text, icon, next }) => (
        <li key={when + title} className="group relative ps-12 pb-8 last:pb-0">
          <span aria-hidden className="absolute top-8 bottom-0 start-4 w-px bg-border group-last:hidden" />
          <span aria-hidden className={cn("absolute top-0 start-0 grid size-8 place-items-center rounded-full border-2 [&_svg]:size-4", next ? "border-dashed border-input text-muted-foreground" : "border-transparent bg-primary/15 text-primary")}>{icon ?? <span className="size-2 rounded-full bg-current" />}</span>
          <p className="pt-1 text-sm text-muted-foreground">{when}</p>
          <p className="mt-1 font-medium text-foreground">{title}</p>
          {text && <p className="mt-1 max-w-prose text-muted-foreground">{text}</p>}
        </li>
      ))}
    </ol>
  );
}
