import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { backdrops, surface, tones, type Backdrop, type Tone } from "@/lib/look";

const widths = { narrow: "max-w-2xl", normal: "max-w-5xl", wide: "max-w-7xl", full: "max-w-none" };
const spaces = { none: "py-0", small: "py-8 sm:py-10", normal: "py-16 sm:py-24", large: "py-24 sm:py-36" };

/** What every section accepts. */
export interface SectionFrame {
  /** Small text above the title. */
  eyebrow?: string;
  title?: string;
  description?: string;
  align?: "start" | "center";
  tone?: Tone;
  space?: keyof typeof spaces;
  /** Lets a link point here: "#contact". */
  id?: string;
  /** A quiet drawing behind everything. */
  backdrop?: Backdrop;
}
export interface SectionProps extends SectionFrame {
  width?: keyof typeof widths;
  children?: ReactNode;
}

/** A full-width band of the page, with its own surface and title. */
export function Section({ eyebrow, title, description, align = "start", tone = "plain", space = "normal", width = "wide", id, backdrop = "none", children }: SectionProps) {
  return (
    <section id={id} aria-label={title} {...surface(tone)} className={cn("relative isolate scroll-mt-20", tones[tone], tone === "card" && "border-x-0 shadow-none", spaces[space])}>
      {backdrop !== "none" && <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10", backdrops[backdrop])} />}
      <div className={cn("@container mx-auto w-full px-4 sm:px-6", widths[width])}>
        {(eyebrow || title || description) && (
          <header className={cn("reveal mb-10 max-w-2xl sm:mb-14", align === "center" && "mx-auto text-center")}>
            {eyebrow && <p className="mb-3 text-sm font-semibold text-primary">{eyebrow}</p>}
            {title && <h2 className="font-heading text-3xl leading-[1.1] font-semibold tracking-[-0.02em] text-balance text-foreground sm:text-4xl lg:text-5xl">{title}</h2>}
            {description && <p className="mt-5 text-lg leading-relaxed text-pretty text-muted-foreground">{description}</p>}
          </header>
        )}
        {children}
      </div>
    </section>
  );
}
