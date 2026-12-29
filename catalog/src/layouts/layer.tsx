import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const places = {
  center: "place-items-center", top: "items-start justify-items-center", bottom: "items-end justify-items-center",
  start: "items-center justify-items-start", end: "items-center justify-items-end",
  "top-start": "items-start justify-items-start", "top-end": "items-start justify-items-end",
  "bottom-start": "items-end justify-items-start", "bottom-end": "items-end justify-items-end",
};

/** Puts content over something else, for example a text over a picture. `shade` keeps a light text readable. */
export function Layer({ base, place = "center", shade, children }: { base?: ReactNode; place?: keyof typeof places; shade?: boolean; children?: ReactNode }) {
  return (
    <div className="isolate grid min-w-0 overflow-hidden rounded-lg *:col-start-1 *:row-start-1">
      <div className="-z-10 min-w-0">{base}</div>
      {shade && <div aria-hidden className="-z-10 bg-black/60" />}
      <div {...(shade ? { "data-tone": "inverse" } : {})} className={cn("grid min-w-0 p-4 text-foreground sm:p-8", places[place])}><div className="min-w-0">{children}</div></div>
    </div>
  );
}
