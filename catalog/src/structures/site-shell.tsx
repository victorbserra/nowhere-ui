import { ListIcon } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import type { Drawer as SiteDrawer } from "@/ui/drawer/drawer";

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
  /** top: name on the left, links on the right. centered: name in the middle. floating: a bar that stands out from the page. side: a column on the left of wide screens. button: everything behind one button. */
  menu?: "top" | "centered" | "floating" | "side" | "button";
  /** How the page ends. columns: groups of links. line: one line. centered: all in the middle. large: the name in big letters, on a dark surface. */
  ending?: "columns" | "line" | "centered" | "large";
  children: ReactNode;
}

/** Frame of a public site: the menu, the page, and links at the end. */
export function SiteShell({ name, logo, links, current, section, action, footer = [], note, tools, options, menu = "top", ending = "columns", children }: SiteShellProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [Drawer, setDrawer] = useState<typeof SiteDrawer>();
  const [loading, setLoading] = useState(false);
  const [fallback, setFallback] = useState(false);
  async function openMenu() {
    if (loading) return;
    setLoading(true);
    try {
      const module = await import("@/ui/drawer/drawer");
      setDrawer(() => module.Drawer);
      setOpen(true);
    } catch {
      // Keep the links reachable if the deployment changed or the network dropped.
      setFallback(true);
      setOpen(true);
    } finally {
      setLoading(false);
    }
  }
  const brand = <a href="/" className="font-heading text-lg font-semibold text-foreground">{logo ? <img src={logo} alt={name} className="h-8 w-auto" /> : name}</a>;
  const items = (list: SiteLink[], className?: string) => list.map(({ text, href }) => {
    const inside = href === current || (list === links && href !== "/" && current.startsWith(`${href}/`));
    return <a key={href} href={href} onClick={() => setOpen(false)} aria-current={href === current ? "page" : inside ? "true" : undefined} className={cn("rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground", inside && "font-medium text-foreground", className)}>{text}</a>;
  });
  const many = links.length > 1;
  const wide = many && menu !== "button";
  const side = menu === "side";
  const floating = menu === "floating";
  const main = (className?: string) => action && <Button asChild tone="primary" size="sm" shape="round" className={className}><a href={action.href}>{action.text}</a></Button>;
  const nav = wide && !side && <nav data-ui-nav="" aria-label={t("menu")} className="hidden gap-1 md:flex">{items(links)}</nav>;
  const menuLinks = <nav data-ui-nav="" aria-label={t("menu")} className="flex flex-col gap-1">{items(links, "py-3 text-base")}</nav>;
  const trigger = <Button tone="quiet" size="icon" aria-label={t("menu")}><ListIcon aria-hidden /></Button>;
  const drawer = many && <div className={cn(side ? "lg:hidden" : wide && "md:hidden")}>
    {Drawer ? <Drawer title={name} open={open} onOpenChange={setOpen} trigger={trigger}>{menuLinks}</Drawer> : <>
      <Button tone="quiet" size="icon" aria-label={t("menu")} aria-expanded={open} aria-busy={loading}
        onClick={fallback ? () => setOpen(!open) : openMenu}><ListIcon aria-hidden /></Button>
      {fallback && open && <div className="absolute inset-x-0 top-full z-40 max-h-[75dvh] overflow-auto bg-card p-4 shadow-lg" onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>{menuLinks}</div>}
    </>}
  </div>;
  const end = <div className="ms-auto flex items-center gap-2 sm:gap-4">{menu !== "centered" && nav}{tools}{main()}{drawer}</div>;
  const bar = menu === "centered"
    ? <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 md:grid md:h-20 md:grid-cols-[1fr_auto_1fr]"><div className="hidden md:block">{nav}</div>{brand}{end}</div>
    : <div className={cn("mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6", floating && "h-14")}>{brand}{end}</div>;
  const parts = section && <nav aria-label={section.title} className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-border px-1 py-1 whitespace-nowrap sm:px-3">{items(section.links)}</nav>;
  const more = footer.flatMap((group) => group.links);
  const last = "text-muted-foreground hover:text-foreground hover:underline";
  const groups = footer.map((group) => <nav key={group.title} aria-label={group.title}><p className="text-sm font-medium text-foreground">{group.title}</p><ul className="mt-3 space-y-2.5 text-sm">{group.links.map(({ text, href }) => <li key={text}><a href={href} className={last}>{text}</a></li>)}</ul></nav>);
  const flat = more.length > 0 && <nav data-ui-nav="" aria-label={t("menu")} className="flex flex-wrap gap-x-6 gap-y-2 text-sm">{more.map(({ text, href }) => <a key={href + text} href={href} className={last}>{text}</a>)}</nav>;
  const closing = (note || options) && <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8 text-sm text-muted-foreground"><p>{note}</p>{options}</div>;
  const inner = "mx-auto flex max-w-7xl px-4 sm:px-6";
  const page = (
    <>
      <main id="content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      {ending === "large" ? (
        <footer data-tone="inverse" className="bg-background text-foreground"><div className={cn(inner, "flex-col gap-14 py-20")}>
          <div className="flex flex-wrap items-start justify-between gap-10">{main()}{groups}</div>
          <p className="font-heading text-[clamp(2.5rem,11vw,9rem)] leading-none font-semibold tracking-[-0.04em] text-balance break-words">{name}</p>
          {closing}
        </div></footer>
      ) : ending === "line" ? (
        <footer className="border-t border-border"><div className={cn(inner, "flex-wrap items-center gap-x-8 gap-y-4 py-8")}>{brand}{flat}<div className="ms-auto flex items-center gap-4 text-sm text-muted-foreground">{note && <p>{note}</p>}{options}</div></div></footer>
      ) : ending === "centered" ? (
        <footer className="border-t border-border bg-subtle"><div className={cn(inner, "flex-col items-center gap-6 py-16 text-center [&_nav]:justify-center")}>{brand}{flat}{note && <p className="text-sm text-muted-foreground">{note}</p>}{options}</div></footer>
      ) : (
        <footer className="border-t border-border bg-subtle"><div className={cn(inner, "flex-col gap-10 py-16")}><div className="flex flex-wrap justify-between gap-10">{brand}{groups}</div>{closing}</div></footer>
      )}
    </>
  );
  return (
    <div className={cn("flex min-h-dvh flex-col", side && "lg:flex-row")}>
      <a href="#content" className="sr-only z-50 rounded-md bg-card px-4 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2">{t("skip")}</a>
      {side && (
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 overflow-y-auto border-e border-border p-6 lg:flex">
          {brand}
          <nav data-ui-nav="" aria-label={t("menu")} className="-mx-3 flex flex-col gap-1">{items(links)}</nav>
          <div className="mt-auto flex flex-col items-start gap-4">{tools}{main()}</div>
        </aside>
      )}
      <header className={cn("sticky z-30", floating ? "top-3 mt-3 px-3" : "top-0 border-b border-border/70 bg-background/85 backdrop-blur-md", side && "lg:hidden")}>
        {floating ? <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl panel-high">{bar}{parts}</div> : <>{bar}{parts}</>}
      </header>
      {side ? <div className="flex min-w-0 flex-1 flex-col">{section && <div className="hidden border-b border-border lg:block">{parts}</div>}{page}</div> : page}
    </div>
  );
}
