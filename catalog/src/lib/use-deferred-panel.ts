import { useEffect, useRef, useState } from "react";

/** Defer panel code until activation. A second click shares the pending import.
 * Closing while it loads cancels opening, but leaves the code ready for next time. */
export function useDeferredPanel<T>(load: () => Promise<T>, inlineFallback = false) {
  const [panel, setPanel] = useState<T>();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const wanted = useRef(false);

  useEffect(() => {
    if (!loading) return;
    function cancel(event: KeyboardEvent) {
      if (event.key === "Escape") wanted.current = false;
    }
    document.addEventListener("keydown", cancel);
    return () => document.removeEventListener("keydown", cancel);
  }, [loading]);

  function change(next: boolean) {
    wanted.current = next;
    if (!next || panel || (failed && inlineFallback)) {
      setOpen(next);
      return;
    }
    if (pending.current) return;
    pending.current = true;
    setLoading(true);
    setFailed(false);
    void Promise.resolve().then(load).then(value => {
      setPanel(() => value);
      setOpen(wanted.current);
    }, () => {
      setFailed(wanted.current);
      setOpen(inlineFallback && wanted.current);
    }).finally(() => {
      pending.current = false;
      setLoading(false);
    });
  }

  return { panel, loading, failed, open, setOpen: change };
}
