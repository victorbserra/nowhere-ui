import { List } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Drawer } from "@/ui/drawer/drawer";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
}

export interface AppShellProps {
  /** Product name. */
  name: string;
  /** Address of the site this app is part of. The name leads there. */
  home?: string;
  items: NavItem[];
  /** Id of the current screen. */
  current: string;
  /** End of the top bar, for example the account menu. */
  actions?: ReactNode;
  /** On wide screens. side: a column with names. rail: a narrow column, with the name under each icon. top: tabs at the top. floating: a column that stands out from the page. */
  menu?: "side" | "rail" | "top" | "floating";
  children: ReactNode;
}

/** Frame of the inner screens. The navigation becomes a drawer on small screens. */
export function AppShell({ name, home, items, current, actions, menu = "side", children }: AppShellProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const title = home ? <a href={home} className="hover:text-primary">{name}</a> : name;
  const list = (kind: "side" | "rail" | "top" = "side") => (
    <nav data-ui-nav="" aria-label={t("menu")} className={cn("flex gap-1", kind === "top" ? "overflow-x-auto" : "flex-col")}>
      {items.map(({ id, label, href, icon }) => (
        <a key={id} href={href} onClick={() => setOpen(false)} aria-current={id === current ? "page" : undefined} className={cn("flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground [&_svg]:size-[1.125rem] [&_svg]:shrink-0", kind === "rail" && "flex-col gap-1 px-1 text-center text-xs leading-tight break-words [&_svg]:size-5", kind === "top" && "gap-2 py-2 whitespace-nowrap", id === current && "bg-primary/12 text-foreground [&_svg]:text-primary")}>{icon}{label}</a>
      ))}
    </nav>
  );
  const top = menu === "top";
  return (
    <div className="flex min-h-dvh">
      {!top && (
        <aside className={cn("sticky hidden shrink-0 flex-col gap-4 overflow-y-auto lg:flex", menu === "floating" ? "top-3 m-3 me-0 h-[calc(100dvh-1.5rem)] w-60 rounded-xl panel p-4" : "top-0 h-dvh border-e border-border bg-card", menu === "side" && "w-60 p-4", menu === "rail" && "w-24 p-2")}>
          <p className={cn("font-semibold", menu === "rail" ? "px-1 py-3 text-center text-xs leading-tight break-words" : "px-3 py-2")}>{title}</p>
          {list(menu === "rail" ? "rail" : "side")}
        </aside>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className={cn("sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card px-4", !actions && !top && "lg:hidden")}>
          <div className="lg:hidden"><Drawer side="left" title={name} open={open} onOpenChange={setOpen} trigger={<Button tone="quiet" size="icon" aria-label={t("menu")}><List aria-hidden /></Button>}>{list()}</Drawer></div>
          <p className={cn("font-semibold", !top && "lg:hidden")}>{title}</p>
          {top && <div className="hidden min-w-0 lg:block">{list("top")}</div>}
          {actions && <div className="ms-auto flex items-center gap-2">{actions}</div>}
        </div>
        <main tabIndex={-1} className="mx-auto outline-none w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
