import { CaretDownIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/ui/icon/icon";

const looks = { panel: "panel", subtle: "bg-subtle", outline: "border border-border" };

export interface CardProps {
  title?: string;
  description?: string;
  /** Buttons or menus at the end of the header. */
  actions?: ReactNode;
  /** Fills the top, from side to side. */
  media?: ReactNode;
  icon?: ReactNode;
  /** Last line, apart from the content. */
  footer?: ReactNode;
  /** The whole card leads there. Needs a title, and no other link inside. */
  href?: string;
  look?: keyof typeof looks;
  /** `side` puts the picture at the start of the line, when there is room. */
  mediaAt?: "top" | "side";
  /** Marks the one that is chosen or recommended. */
  selected?: boolean;
  /** Opens and closes at the title. */
  collapsible?: boolean;
  /** Starts closed. Needs `collapsible`. */
  closed?: boolean;
  /** The content is on its way. */
  loading?: boolean;
  className?: string;
  children?: ReactNode;
}

export function Card({ title, description, actions, media, mediaAt = "top", icon, footer, href, look = "panel", selected, collapsible, closed, loading, className, children }: CardProps) {
  const surface = cn("group relative flex min-w-0 flex-col rounded-lg p-5", looks[look], href && "panel-live", selected && "ring-2 ring-primary", className);
  const content = loading ? <div aria-hidden className="space-y-2.5 *:h-4 *:animate-pulse *:rounded-sm *:bg-subtle"><div /><div /><div className="w-2/3" /></div> : children;
  const name = (
    <div className="min-w-0">
      {title && <h2 className="font-semibold text-foreground">{href ? <a href={href} className="outline-offset-4 after:absolute after:inset-0 after:rounded-lg">{title}</a> : title}</h2>}
      {description && <p className="mt-1 text-sm text-pretty text-muted-foreground">{description}</p>}
    </div>
  );
  if (collapsible) return (
    <details open={!closed} className={cn(surface, "group/card block")}>
      <summary className="flex list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">{name}<CaretDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open/card:rotate-180" /></summary>
      <div className="mt-4">{actions && <div className="mb-4 flex flex-wrap gap-2">{actions}</div>}{content}</div>
    </details>
  );
  const body = (
    <>
      {icon && <div className="mb-4"><Icon icon={icon} framed /></div>}
      {(title || actions) && <header className={cn("flex flex-wrap items-start justify-between gap-2", Boolean(content) && "mb-4")}>{name}{actions}</header>}
      {content}
      {footer && <footer className="mt-auto pt-5"><div className="border-t border-border pt-4 text-sm text-muted-foreground">{footer}</div></footer>}
    </>
  );
  if (media && mediaAt === "side") return (
    <section aria-label={title} aria-busy={loading || undefined} className={cn(surface, "@container")}>
      <div className="flex flex-1 flex-col gap-5 @md:flex-row"><div className="-m-5 mb-0 overflow-hidden rounded-t-lg *:h-full *:rounded-none @md:me-0 @md:-mb-5 @md:w-2/5 @md:shrink-0 @md:rounded-s-lg @md:rounded-e-none">{media}</div><div className="flex min-w-0 flex-1 flex-col">{body}</div></div>
    </section>
  );
  return (
    <section aria-label={title} aria-busy={loading || undefined} className={surface}>
      {media && <div className="-mx-5 -mt-5 mb-5 overflow-hidden rounded-t-lg *:rounded-none">{media}</div>}
      {body}
    </section>
  );
}
