import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The main places, where the thumb reaches. From 3 to 5, only on phones. */
export function BottomNav({ label, items, current }: { label: string; items: { text: string; href: string; icon: ReactNode }[]; /** Address of the open one. */ current?: string }) {
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="flex">{items.map(({ text, href, icon }) => <li key={href} className="flex-1"><a href={href} aria-current={href === current ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-xs text-muted-foreground [&_svg]:size-6", href === current && "font-medium text-primary")}>{icon}{text}</a></li>)}</ul>
    </nav>
  );
}
