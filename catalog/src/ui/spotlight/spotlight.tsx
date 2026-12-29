import type { ReactNode } from "react";

/** A light that follows the mouse over a surface. One or two on a page, for what matters most. */
export function Spotlight({ children }: { children: ReactNode }) {
  return (
    <div onPointerMove={({ currentTarget, clientX, clientY }) => { const box = currentTarget.getBoundingClientRect(); currentTarget.style.setProperty("--x", `${clientX - box.left}px`); currentTarget.style.setProperty("--y", `${clientY - box.top}px`); }} className="panel group relative isolate overflow-hidden rounded-xl p-6 sm:p-8">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(28rem_circle_at_var(--x,50%)_var(--y,0%),color-mix(in_oklab,var(--primary)_18%,transparent),transparent_70%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className="flex flex-col gap-4">{children}</div>
    </div>
  );
}
