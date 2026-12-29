import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Section, type SectionFrame } from "@/layouts/section";

/** A text beside a picture. `flip` puts the picture first, to alternate down the page. */
export function Story({ title, eyebrow, description, media, flip, children, ...frame }: SectionFrame & { media: ReactNode; flip?: boolean; children?: ReactNode }) {
  return (
    <Section {...frame}>
      <div className="grid items-center gap-10 @3xl:grid-cols-2 @3xl:gap-16">
        <div className={cn("reveal flex min-w-0 flex-col items-start gap-6", flip && "@3xl:order-2")}>
          <div>
            {eyebrow && <p className="mb-3 text-sm font-medium text-primary">{eyebrow}</p>}
            <h2 className="font-heading text-3xl leading-[1.1] font-semibold tracking-[-0.02em] text-balance text-foreground sm:text-4xl">{title}</h2>
          </div>
          {description && <p className="text-lg text-pretty text-muted-foreground">{description}</p>}
          {children}
        </div>
        <div className="reveal min-w-0">{media}</div>
      </div>
    </Section>
  );
}
