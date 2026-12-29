import type { ReactNode } from "react";

/** A line that keeps moving, for decoration. It stops under the pointer and for people who ask for less motion. */
export function Marquee({ children }: { children: ReactNode }) {
  const line = "flex shrink-0 animate-marquee items-center gap-12 pe-12 group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] motion-reduce:animate-none";
  return <div className="group flex overflow-hidden motion-reduce:flex-wrap"><div className={line}>{children}</div><div aria-hidden inert className={`${line} motion-reduce:hidden`}>{children}</div></div>;
}
