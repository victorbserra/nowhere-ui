import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { backdrops, surface, tones, type Backdrop, type Tone } from "@/lib/look";

export interface HeroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  /** One main button, and at most one more. */
  actions?: ReactNode;
  /** A picture, a form, a product: anything. */
  media?: ReactNode;
  /** A small line below the buttons: a guarantee, a rating, who already uses it. */
  proof?: ReactNode;
  /** center: text in the middle and media below. split: side by side. cover: text over the media. editorial: a large title, and the text at the side. */
  look?: "center" | "split" | "cover" | "editorial";
  tone?: Tone;
  /** A quiet drawing behind everything. */
  backdrop?: Backdrop;
}

/** Says what this is, for whom, and what to do next. One per page. */
export function Hero({ eyebrow, title, description, actions, media, proof, look = "center", tone = "plain", backdrop = "none" }: HeroProps) {
  const cover = look === "cover" && media;
  const middle = look === "center";
  const heading = <h1 className={cn("rise font-heading leading-[1.04] font-semibold tracking-[-0.03em] text-balance text-foreground", look === "split" ? "text-4xl sm:text-5xl xl:text-6xl" : "text-5xl sm:text-6xl lg:text-7xl")}>{title}</h1>;
  const top = eyebrow && <p className="mb-5 text-sm font-semibold text-primary">{eyebrow}</p>;
  const more = (
    <>
      {description && <p className={cn("rise max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground [animation-delay:60ms] sm:text-xl", middle && "mx-auto")}>{description}</p>}
      {actions && <div className={cn("rise mt-9 flex flex-wrap gap-3 [animation-delay:120ms]", middle && "justify-center")}>{actions}</div>}
      {proof && <div className={cn("mt-8 flex text-sm text-muted-foreground", middle && "justify-center")}>{proof}</div>}
    </>
  );
  const words = <div className={cn("min-w-0", middle && "mx-auto max-w-5xl text-center", cover && "max-w-4xl")}>{top}{heading}<div className="mt-6">{more}</div></div>;
  if (cover) return (
    <section aria-label={title} data-tone="inverse" className="isolate grid min-h-[min(88dvh,54rem)] overflow-hidden bg-background text-foreground *:col-start-1 *:row-start-1">
      <div className="grid min-h-0 *:h-full *:rounded-none [&_img]:h-full">{media}</div>
      <div aria-hidden className="bg-gradient-to-t from-black/90 via-black/55 to-black/25" />
      <div className="mx-auto flex w-full max-w-7xl items-end px-4 py-14 sm:px-6 sm:py-20">{words}</div>
    </section>
  );
  return (
    <section aria-label={title} {...surface(tone)} className={cn("relative isolate overflow-hidden", tones[tone], tone === "card" && "border-x-0 shadow-none")}>
      {backdrop !== "none" && <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10", backdrops[backdrop])} />}
      <div className={cn("mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24", middle && "sm:gap-16 lg:py-32", look === "split" && media && "items-center lg:grid-cols-2 lg:gap-16")}>
        {look === "editorial" ? <div>{top}<div className="grid items-end gap-8 lg:grid-cols-[7fr_4fr] lg:gap-16">{heading}<div>{more}</div></div></div> : words}
        {media && <div className="rise min-w-0 [animation-delay:160ms]">{media}</div>}
      </div>
    </section>
  );
}
