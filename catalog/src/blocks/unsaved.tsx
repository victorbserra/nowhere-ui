import { useEffect, useRef, useState } from "react";
import { ConfirmAction } from "@/blocks/confirm-action";
import { useLocale } from "@/lib/locale";

/**
 * Asks before throwing away what was typed: on `guard`, on links of the app and when the tab closes.
 * shortcut: the back button of the browser is not covered, it needs a router.
 */
export function useUnsaved() {
  const { t } = useLocale();
  const [forms, setForms] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState<{ action: () => void } | null>(null);
  const leaving = useRef(false);
  const dirty = Object.values(forms).some(Boolean);

  useEffect(() => {
    if (!dirty) return;
    leaving.current = false;
    const leave = (event: BeforeUnloadEvent) => { if (!leaving.current) event.preventDefault(); };
    const follow = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"], a[href^="/"]');
      if (!link || leaving.current || link.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey || link.href === window.location.href) return;
      event.preventDefault();
      event.stopPropagation();
      setPending({ action: () => {
        leaving.current = true;
        // A link of a closed menu is no longer on the page.
        const again = document.body.appendChild(Object.assign(document.createElement("a"), { href: link.href }));
        again.click();
        again.remove();
      } });
    };
    window.addEventListener("beforeunload", leave);
    document.addEventListener("click", follow, true);
    return () => {
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("click", follow, true);
    };
  }, [dirty]);

  return {
    dirty,
    /** Pass to `onDirtyChange` of each form, with a name for the form. */
    track: (form: string) => (isDirty: boolean) => setForms((current) => ({ ...current, [form]: isDirty })),
    guard: (action: () => void) => (dirty ? setPending({ action }) : action()),
    /** Render it anywhere in the screen. */
    prompt: (
      <ConfirmAction open={pending !== null} onOpenChange={(open) => { if (!open) setPending(null); }} title={t("discardTitle")} description={t("discardDescription")} confirmLabel={t("discard")} cancelLabel={t("keepEditing")} onConfirm={() => pending?.action()} />
    ),
  };
}
