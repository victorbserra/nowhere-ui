import { useState } from "react";
import { ConfirmAction } from "@/blocks/confirm-action";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Select } from "@/ui/select/select";

export interface BulkActionsProps {
  /** How many records are selected. With none, nothing shows. */
  count: number;
  /** Fields that can be set on all of them at once. */
  choices?: { id: string; label: string; options: string[] }[];
  onSet: (field: string, value: string) => Promise<unknown>;
  onRemove: () => Promise<unknown>;
  /** A record is open with changes that were not saved. */
  disabled?: boolean;
  /** The screen offers to undo a removal. */
  undoable?: boolean;
}

/** Acts on the selected records. Both actions ask first, and say how many records they reach. */
export function BulkActions({ count, choices = [], onSet, onRemove, disabled, undoable }: BulkActionsProps) {
  const { t, formatNumber } = useLocale();
  const [asking, setAsking] = useState<{ title: string; description: string; label: string; run: () => Promise<unknown> } | null>(null);
  const [open, setOpen] = useState(false);
  const ask = (next: NonNullable<typeof asking>) => { setAsking(next); setOpen(true); };
  const n = formatNumber(count);
  return (
    <>
      {count > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {choices.map(({ id, label, options }) => (
            <Select
              key={id}
              aria-label={t("setField", { field: label })}
              disabled={disabled}
              value=""
              onValueChange={(value) => value && ask({ title: t("setTitle", { field: label, value }), description: t("setDescription", { n }), label: t("setConfirm"), run: () => onSet(id, value) })}
              options={[{ value: "", label: t("setField", { field: label }) }, ...options.map((value) => ({ value, label: value }))]}
            />
          ))}
          <Button tone="danger" disabled={disabled} onClick={() => ask({ title: t("removeManyTitle"), description: t(undoable ? "removeManyUndo" : "removeManyDescription", { n }), label: t("remove"), run: onRemove })}>{t("remove")}</Button>
          {disabled && <p className="text-xs text-muted-foreground">{t("saveFirst")}</p>}
        </div>
      )}
      {asking && <ConfirmAction open={open} onOpenChange={setOpen} title={asking.title} description={asking.description} confirmLabel={asking.label} onConfirm={async () => { await asking.run(); }} />}
    </>
  );
}
