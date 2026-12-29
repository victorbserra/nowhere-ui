import { rowSelectionFeature, tableFeatures, type ReactTable, type Row } from "@tanstack/react-table";
import { useLocale } from "@/lib/locale";
import { Checkbox } from "@/ui/checkbox/checkbox";
import { allRows, type RowRecord, type TableFeature } from "@/ui/table/table";

const engine = tableFeatures({ rowSelectionFeature });
type Typed = ReactTable<typeof engine, RowRecord>;

export const select: TableFeature = {
  id: "select",
  engine,
  Toolbar: function SelectToolbar({ table, selectionActions }) {
    const { t } = useLocale();
    // Only rows of the current search, so nobody acts on a row they cannot find.
    const chosen = allRows(table).filter((row) => (row as unknown as Row<typeof engine, RowRecord>).getIsSelected()).map((row) => row.original);
    return (
      <>
        <p role="status" className="text-sm text-muted-foreground">{t("selected", { n: chosen.length })}</p>
        {selectionActions?.(chosen)}
      </>
    );
  },
  Leading: {
    Head: function SelectHead({ table }) {
      const { t } = useLocale();
      const typed = table as unknown as Typed;
      const every = typed.getIsAllRowsSelected();
      return <Checkbox aria-label={t("selectAll")} checked={every || (typed.getIsSomeRowsSelected() && "indeterminate")} onCheckedChange={() => typed.toggleAllRowsSelected(!every)} />;
    },
    Cell: function SelectCell({ row }) {
      const { t } = useLocale();
      const typed = row as unknown as Row<typeof engine, RowRecord>;
      return <Checkbox aria-label={t("selectRow")} checked={typed.getIsSelected()} onCheckedChange={(checked) => typed.toggleSelected(checked === true)} />;
    },
  },
};
