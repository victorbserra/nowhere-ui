import { useState } from "react";
import { useLocale } from "@/lib/locale";
import { Alert } from "@/ui/alert/alert";
import { Button } from "@/ui/button/button";
import { Dialog } from "@/ui/dialog/dialog";

export interface ConfirmActionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A question. */
  title: string;
  /** What is lost. */
  description: string;
  /** Names the action, for example "Delete". Never "Yes" or "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  /** When it fails, the dialog stays open and shows the message of the error. */
  onConfirm: () => void | Promise<void>;
}

export function ConfirmAction({ open, onOpenChange, title, description, confirmLabel, cancelLabel, onConfirm }: ConfirmActionProps) {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  function change(next: boolean) {
    setFailure(null);
    onOpenChange(next);
  }
  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      change(false);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog alert open={open} onOpenChange={change} title={title} description={description} actions={<><Button onClick={() => change(false)}>{cancelLabel ?? t("cancel")}</Button><Button tone="danger" loading={busy} onClick={confirm}>{confirmLabel}</Button></>}>
      {failure !== null && <Alert tone="danger" title={t("submitError")}>{failure}</Alert>}
    </Dialog>
  );
}
