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
  children: ReactNode;
}

/** Frame of the inner screens. The navigation becomes a drawer on small screens. */
export function AppShell({ name, home, items, current, actions, children }: AppShellProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const title = home ? <a href={home} className="hover:text-primary">{name}</a> : name;
  const links = (
    <nav aria-label={t("menu")} className="flex flex-col gap-1">
      {items.map(({ id, label, href, icon }) => (
        <a key={id} href={href} onClick={() => setOpen(false)} aria-current={id === current ? "page" : undefined} className={cn("flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground [&_svg]:size-[1.125rem] [&_svg]:shrink-0", id === current && "bg-primary/12 text-foreground [&_svg]:text-primary")}>{icon}{label}</a>
      ))}
    </nav>
  );
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-4 overflow-y-auto border-e border-border bg-card p-4 lg:flex">
        <p className="px-3 py-2 font-semibold">{title}</p>
        {links}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className={cn("sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card px-4", !actions && "lg:hidden")}>
          <div className="lg:hidden"><Drawer side="left" title={name} open={open} onOpenChange={setOpen} trigger={<Button tone="quiet" size="icon" aria-label={t("menu")}><List aria-hidden /></Button>}>{links}</Drawer></div>
          <p className="font-semibold lg:hidden">{title}</p>
          {actions && <div className="ms-auto flex items-center gap-2">{actions}</div>}
        </div>
        <main tabIndex={-1} className="mx-auto outline-none w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
