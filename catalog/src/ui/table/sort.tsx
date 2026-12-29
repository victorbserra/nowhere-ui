import { ArrowDown, ArrowUp, ArrowsDownUp } from "@phosphor-icons/react";
import { createSortedRowModel, rowSortingFeature, tableFeatures, type Column } from "@tanstack/react-table";
import { isNumeric, type RowRecord, type TableFeature } from "@/ui/table/table";

const engine = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() });
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** Click a heading to sort. Missing values always go last. */
export const sort: TableFeature = {
  id: "sort",
  engine,
  column: (definition, column) => ({
    ...definition,
    sortUndefined: "last",
    sortFn: (a: { getValue: (id: string) => unknown }, b: typeof a, id: string) => {
      const [left, right] = [a.getValue(id), b.getValue(id)];
      return isNumeric(column) ? Number(left) - Number(right) : collator.compare(String(left), String(right));
    },
  }) as typeof definition,
  Heading: ({ table, columnId, children }) => {
    const column = table.getColumn(columnId) as unknown as Column<typeof engine, RowRecord>;
    const sorted = column.getIsSorted();
    const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowsDownUp;
    return (
      <button type="button" onClick={column.getToggleSortingHandler()} className="-mx-1 inline-flex items-center gap-1 rounded-sm px-1 py-1 font-medium hover:text-foreground">
        {children}
        <Icon aria-hidden className={sorted ? "size-3.5 text-foreground" : "size-3.5 opacity-50"} />
      </button>
    );
  },
};
