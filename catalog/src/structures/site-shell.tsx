import { ListIcon } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Drawer } from "@/ui/drawer/drawer";

export interface SiteLink {
  text: string;
  href: string;
}
export interface SiteShellProps {
  /** Name of the company, product or person. */
  name: string;
  /** Address of an image. Without it, the name is written. */
  logo?: string;
  links: SiteLink[];
  /** Address of the current page. */
  current: string;
  /** The part of the site the person is in, when it has a menu of its own. */
  section?: { title: string; links: SiteLink[] };
  /** The one thing visitors should do. */
  action?: SiteLink;
  /** Groups of links at the end of the page. */
  footer?: { title: string; links: SiteLink[] }[];
  /** Last line: company number, copyright. */
  note?: string;
  /** Before the main button, such as the cart. */
  tools?: ReactNode;
  /** At the end of the last line, such as the choice of light or dark. */
  options?: ReactNode;
  children: ReactNode;
}

/** Frame of a public site: menu at the top, links at the end. */
export function SiteShell({ name, logo, links, current, section, action, footer = [], note, tools, options, children }: SiteShellProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const brand = <a href="/" className="font-heading text-lg font-semibold text-foreground">{logo ? <img src={logo} alt={name} className="h-8 w-auto" /> : name}</a>;
  const items = (list: SiteLink[], className?: string) => list.map(({ text, href }) => {
    const inside = href === current || (list === links && href !== "/" && current.startsWith(`${href}/`));
    return <a key={href} href={href} onClick={() => setOpen(false)} aria-current={href === current ? "page" : inside ? "true" : undefined} className={cn("rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground", inside && "font-medium text-foreground", className)}>{text}</a>;
  });
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#content" className="sr-only z-50 rounded-md bg-card px-4 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2">{t("skip")}</a>
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          {brand}
          {links.length > 1 && <nav aria-label={t("menu")} className="ms-auto hidden gap-1 md:flex">{items(links)}</nav>}
          {tools && <div className={cn("flex items-center", links.length > 1 ? "max-md:ms-auto" : "ms-auto")}>{tools}</div>}
          {action && <Button asChild tone="primary" size="sm" shape="round" className={cn(!tools && "max-md:ms-auto", !tools && links.length < 2 && "ms-auto")}><a href={action.href}>{action.text}</a></Button>}
          {links.length > 1 && <div className={cn("md:hidden", !action && !tools && "ms-auto")}><Drawer title={name} open={open} onOpenChange={setOpen} trigger={<Button tone="quiet" size="icon" aria-label={t("menu")}><ListIcon aria-hidden /></Button>}><nav aria-label={t("menu")} className="flex flex-col gap-1">{items(links, "py-3 text-base")}</nav></Drawer></div>}
        </div>
        {section && <nav aria-label={section.title} className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-border px-1 py-1 whitespace-nowrap sm:px-3">{items(section.links)}</nav>}
      </header>
      <main id="content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <footer className="border-t border-border bg-subtle">
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-16 sm:px-6">
          <div className="flex flex-wrap justify-between gap-10">
            {brand}
            {footer.map((group) => <nav key={group.title} aria-label={group.title}><p className="text-sm font-medium text-foreground">{group.title}</p><ul className="mt-3 space-y-2.5 text-sm">{group.links.map(({ text, href }) => <li key={text}><a href={href} className="text-muted-foreground hover:text-foreground hover:underline">{text}</a></li>)}</ul></nav>)}
          </div>
          {(note || options) && <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8 text-sm text-muted-foreground"><p>{note}</p>{options}</div>}
        </div>
      </footer>
    </div>
  );
}
