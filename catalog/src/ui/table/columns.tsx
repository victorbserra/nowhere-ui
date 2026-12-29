import { ColumnsIcon } from "@phosphor-icons/react";
import { columnVisibilityFeature, tableFeatures, type ReactTable } from "@tanstack/react-table";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Checkbox } from "@/ui/checkbox/checkbox";
import { Popover } from "@/ui/popover/popover";
import type { RowRecord, TableFeature } from "@/ui/table/table";

const engine = tableFeatures({ columnVisibilityFeature });

/** The person chooses which columns to see. The last one cannot be hidden. */
export const columns: TableFeature = {
  id: "columns",
  engine,
  Toolbar: function ColumnsToolbar({ table, columns }) {
    const { t } = useLocale();
    const typed = table as unknown as ReactTable<typeof engine, RowRecord>;
    const shown = typed.getVisibleLeafColumns().length;
    return (
      <Popover label={t("columns")} trigger={<Button><ColumnsIcon aria-hidden /> {t("columns")}</Button>}>
        <ul className="flex flex-col">
          {columns.map(({ id, label }) => {
            const column = typed.getColumn(id)!;
            const visible = column.getIsVisible();
            return <li key={id}><label className="flex min-h-9 items-center gap-2 pe-3 text-sm"><Checkbox checked={visible} disabled={visible && shown === 1} onCheckedChange={(on) => column.toggleVisibility(on === true)} />{label}</label></li>;
          })}
        </ul>
      </Popover>
    );
  },
};
