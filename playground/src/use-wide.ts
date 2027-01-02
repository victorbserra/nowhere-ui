import { useSyncExternalStore } from "react";

/** Widths where the Playground changes its structure, and not only its sizes. */
const AT = { tablet: "(min-width: 48rem)", desktop: "(min-width: 64rem)" };

/** Without media queries, as in a test, the page is the desktop one. */
export function useWide(from: keyof typeof AT): boolean {
  return useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia?.(AT[from]);
      media?.addEventListener?.("change", changed);
      return () => media?.removeEventListener?.("change", changed);
    },
    () => window.matchMedia?.(AT[from])?.matches ?? true,
  );
}
