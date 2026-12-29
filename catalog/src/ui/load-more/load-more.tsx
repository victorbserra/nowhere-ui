import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";

export interface LoadMoreProps {
  onLoad: () => Promise<void>;
  /** False when there is nothing else. */
  more: boolean;
  /** Loads when the end comes near. Without it, waits for a click, so the footer can be reached. */
  auto?: boolean;
}

/** The end of a long list. When it fails, it stops and lets the person try again. */
export function LoadMore({ onLoad, more, auto }: LoadMoreProps) {
  const { t } = useLocale();
  const end = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const load = async () => { setState("busy"); try { await onLoad(); setState("idle"); } catch { setState("failed"); } };
  const next = useRef(load);
  next.current = load;
  useEffect(() => {
    if (!auto || !more || state !== "idle" || !end.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) void next.current(); }, { rootMargin: "400px" });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [auto, more, state]);
  if (!more) return null;
  return <div ref={end} className="flex flex-col items-center gap-2 py-6">{state === "failed" && <p role="alert" className="text-sm text-danger">{t("errorTitle")}</p>}<Button loading={state === "busy"} onClick={load}>{t(state === "failed" ? "retry" : state === "busy" ? "loading" : "loadMore")}</Button></div>;
}
