import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { surface, tones, type Tone } from "@/lib/look";

/** One last invitation, near the end of the page. */
export function CallToAction({ title, description, actions, tone = "primary", id }: { title: string; description?: string; actions: ReactNode; tone?: Tone; id?: string }) {
  return (
    <section id={id} aria-label={title} className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
      <div {...surface(tone)} className={cn("flex flex-col items-start justify-between gap-8 relative isolate overflow-hidden rounded-2xl p-8 sm:p-14 lg:flex-row lg:items-center", tones[tone])}>
        <div aria-hidden className="backdrop-rays pointer-events-none absolute inset-0 -z-10 opacity-60" />
        <div className="max-w-2xl"><h2 className="font-heading text-3xl leading-[1.1] font-semibold tracking-[-0.02em] sm:text-4xl text-balance text-foreground">{title}</h2>{description && <p className="mt-3 text-lg text-muted-foreground">{description}</p>}</div>
        <div className="flex flex-wrap gap-3">{actions}</div>
      </div>
    </section>
  );
}
