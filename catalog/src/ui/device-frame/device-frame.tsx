import type { ReactNode } from "react";

/** A picture of your product inside a browser or a phone. */
export function DeviceFrame({ device = "browser", address, children }: { device?: "browser" | "phone"; /** Written in the bar of the browser. */ address?: string; children: ReactNode }) {
  if (device === "phone") return <div className="mx-auto w-full max-w-72 rounded-[2.5rem] border border-border bg-foreground p-2.5 shadow-(--lift-high)"><div className="relative overflow-hidden rounded-[2rem] bg-background *:rounded-none">{children}<span aria-hidden className="absolute top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-foreground" /></div></div>;
  return (
    <div className="panel-high overflow-hidden rounded-xl">
      <div aria-hidden className="flex h-10 items-center gap-1.5 border-b border-border bg-subtle px-4">{[0, 1, 2].map((n) => <span key={n} className="size-2.5 rounded-full bg-border" />)}{address && <span className="mx-auto max-w-[60%] truncate rounded-md bg-card px-4 py-1 text-xs text-muted-foreground">{address}</span>}</div>
      <div className="*:rounded-none">{children}</div>
    </div>
  );
}
