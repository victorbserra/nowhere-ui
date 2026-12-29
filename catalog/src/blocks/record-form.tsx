import { X } from "@phosphor-icons/react";
import { useState } from "react";
import { ConfirmAction } from "@/blocks/confirm-action";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Card } from "@/ui/card/card";
import { Form, type FormField, type FormValues } from "@/ui/form/form";

export interface RecordFormProps {
  title: string;
  fields: FormField[];
  /** `null` for a new record. */
  record: FormValues | null;
  onSave: (values: FormValues) => Promise<void>;
  onRemove: () => Promise<void>;
  onClose: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  /** The screen offers to undo a removal. */
  undoable?: boolean;
  /** Data of a server: still on its way, or why it was refused. Without it, a change counts as saved right away. */
  sync?: { saving: boolean; refused?: string };
}

export function RecordForm({ title, fields, record, onSave, onRemove, onClose, onDirtyChange, undoable, sync }: RecordFormProps) {
  const { t } = useLocale();
  const [asking, setAsking] = useState(false);
  return (
    <Card title={title} description={record ? undefined : t("newRecord")} actions={<Button tone="quiet" size="icon" className="-my-2" aria-label={t("backToList")} onClick={onClose}><X aria-hidden /></Button>}>
      <Form fields={fields} value={record ?? undefined} hold={Boolean(sync?.refused)} onSubmit={onSave} submitLabel={t("save")} doneLabel={sync?.saving || sync?.refused ? undefined : t("saved")} onDirtyChange={onDirtyChange} actions={record && <Button tone="danger" onClick={() => setAsking(true)}>{t("remove")}</Button>} />
      {sync?.refused && <p className="mt-3 text-sm text-danger">{sync.refused}</p>}
      <ConfirmAction open={asking} onOpenChange={setAsking} title={t("removeTitle")} description={t(undoable ? "removeUndo" : "removeDescription")} confirmLabel={t("remove")} onConfirm={onRemove} />
    </Card>
  );
}
