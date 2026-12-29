import { CaretRightIcon } from "@phosphor-icons/react";
import { rowExpandingFeature, tableFeatures, type Row } from "@tanstack/react-table";
import { useLocale } from "@/lib/locale";
import type { RowRecord, TableFeature } from "@/ui/table/table";

const engine = tableFeatures({ rowExpandingFeature });
type Typed = Row<typeof engine, RowRecord>;

/** Opens more about a row, under it. Without `detail` in the table, it lists the fields that are not columns. */
export const expand: TableFeature = {
  id: "expand",
  engine,
  // A new order or a new search keeps open what the person opened.
  options: { autoResetExpanded: false, getRowCanExpand: () => true },
  scrollClassName: "@container",
  Leading: {
    Head: () => null,
    Cell: function ExpandCell({ row }) {
      const { t } = useLocale();
      const typed = row as unknown as Typed;
      const open = typed.getIsExpanded();
      return <button type="button" aria-expanded={open} aria-label={t("details")} onClick={() => typed.toggleExpanded(!open)} className="grid size-8 place-items-center rounded-sm text-muted-foreground hover:text-foreground"><CaretRightIcon aria-hidden weight="bold" className={open ? "size-3.5 rotate-90 transition-transform" : "size-3.5 transition-transform rtl:rotate-180"} /></button>;
    },
  },
  Row: function ExpandRow({ row, className, columnCount, detail, children }) {
    const { t } = useLocale();
    const open = (row as unknown as Typed).getIsExpanded();
    const columns = new Set(row.getAllCells().map((cell) => cell.column.id));
    const rest = open && !detail ? Object.entries(row.original).filter(([name, value]) => name !== "rowId" && !columns.has(name) && value !== null && value !== undefined && value !== "" && typeof value !== "object") : [];
    return (
      <>
        <tr className={className}>{children}</tr>
        {open && (
          <tr className="border-b border-border bg-subtle/40 last:border-0">
            <td colSpan={columnCount} className="px-4 py-4">
              {detail ? detail(row.original) : rest.length
                ? <dl className="grid gap-x-8 gap-y-3 @md:grid-cols-2 @2xl:grid-cols-3">{rest.map(([name, value]) => <div key={name}><dt className="text-xs text-muted-foreground">{name}</dt><dd className="mt-0.5">{String(value)}</dd></div>)}</dl>
                : <p className="text-muted-foreground">{t("noDetails")}</p>}
            </td>
          </tr>
        )}
      </>
    );
  },
};
