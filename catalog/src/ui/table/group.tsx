import { CaretRightIcon } from "@phosphor-icons/react";
import { columnGroupingFeature, tableFeatures, type ReactTable } from "@tanstack/react-table";
import { Fragment, useState } from "react";
import { useLocale } from "@/lib/locale";
import { Select } from "@/ui/select/select";
import { isNumeric, type RowRecord, type TableFeature } from "@/ui/table/table";

const engine = tableFeatures({ columnGroupingFeature });
type Typed = ReactTable<typeof engine, RowRecord>;

/** The person puts together the rows with the same value. The engine only keeps the choice: the groups follow the order of the rows. */
export const group: TableFeature = {
  id: "group",
  engine,
  options: { groupedColumnMode: false },
  Toolbar: function GroupToolbar({ table, columns }) {
    const { t } = useLocale();
    const typed = table as unknown as Typed;
    const options = columns.filter((column) => !isNumeric(column) && column.format !== "date").map(({ id, label }) => ({ value: id, label: t("groupBy", { name: label }) }));
    return <Select aria-label={t("group")} value={typed.state.grouping[0] ?? ""} onValueChange={(id) => typed.setGrouping(id ? [id] : [])} emptyLabel={t("noGroups")} options={options} />;
  },
  Body: function GroupBody({ table, rows, columnCount, renderRow }) {
    const { t } = useLocale();
    const [closed, setClosed] = useState<string[]>([]);
    const by = (table as unknown as Typed).state.grouping[0];
    if (!by) return rows.map(renderRow);
    const groups = new Map<string, { row: (typeof rows)[number]; index: number }[]>();
    rows.forEach((row, index) => { const name = String(row.original[by] ?? ""); groups.set(name, [...(groups.get(name) ?? []), { row, index }]); });
    return [...groups].map(([name, list]) => {
      const key = `${by}:${name}`;
      const open = !closed.includes(key);
      return (
        <Fragment key={key}>
          <tr className="border-b border-border bg-subtle">
            <th scope="rowgroup" colSpan={columnCount} className="px-3 py-1.5 text-start font-medium">
              <button type="button" aria-expanded={open} onClick={() => setClosed(open ? [...closed, key] : closed.filter((one) => one !== key))} className="flex min-h-8 items-center gap-2 rounded-sm">
                <CaretRightIcon aria-hidden weight="bold" className={open ? "size-3.5 rotate-90" : "size-3.5 rtl:rotate-180"} />{name || t("noValue")}{" "}<span className="font-normal text-muted-foreground tabular-nums">{list.length}</span>
              </button>
            </th>
          </tr>
          {open && list.map(({ row, index }) => renderRow(row, index))}
        </Fragment>
      );
    });
  },
};
