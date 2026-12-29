import type { CSSProperties } from "react";
import { toast, Toaster as Sonner } from "sonner";
import { useLocale } from "@/lib/locale";

const COLORS = { "--normal-bg": "var(--card)", "--normal-text": "var(--foreground)", "--normal-border": "var(--border)", "--border-radius": "var(--radius)" } as CSSProperties;

/** Place it once in the app. */
export function Toaster() {
  const { t } = useLocale();
  // Above dialogs, and still clickable while one of them is open.
  return <Sonner position="bottom-right" containerAriaLabel={t("notifications")} style={COLORS} className="pointer-events-auto" toastOptions={{ actionButtonStyle: { background: "var(--primary)", color: "var(--primary-foreground)", minHeight: 32 } }} />;
}

/**
 * Says what just happened, for a few seconds. Problems that need an answer belong in Alert.
 * Only the last one stays: undoing an older change could overwrite a newer one.
 */
export function notify(message: string, undo?: { label: string; run: () => Promise<unknown>; failed: string }) {
  toast.dismiss();
  toast(message, undo && { duration: 10_000, action: { label: undo.label, onClick: () => { undo.run().catch(() => toast(undo.failed)); } } });
}

const tones = { success: toast.success, warning: toast.warning, danger: toast.error };

/** The same, with a color, an icon and a second line. */
export function tell(message: string, { tone, description }: { tone?: keyof typeof tones; description?: string } = {}) {
  (tone ? tones[tone] : toast)(message, { description });
}

/** Follows something that takes time: one message that goes from waiting to done, or to what went wrong. */
export function follow<T>(task: Promise<T>, texts: { busy: string; done: string | ((result: T) => string); failed: string }) {
  toast.promise(task, { loading: texts.busy, success: texts.done, error: texts.failed });
  return task;
}
