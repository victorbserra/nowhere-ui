import { MagnifyingGlass } from "@phosphor-icons/react";
import { columnFilteringFeature, createFilteredRowModel, globalFilteringFeature, tableFeatures, type ReactTable } from "@tanstack/react-table";
import { useLocale } from "@/lib/locale";
import { Input } from "@/ui/input/input";
import type { RowRecord, TableFeature } from "@/ui/table/table";

const engine = tableFeatures({ columnFilteringFeature, globalFilteringFeature, filteredRowModel: createFilteredRowModel() });
const plain = (value: unknown) => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** One search box for all columns. Ignores case and accents. */
export const filter: TableFeature = {
  id: "filter",
  engine,
  options: {
    globalFilterFn: (row: { getValue: (id: string) => unknown }, id: string, search: string) => plain(row.getValue(id)).includes(plain(search)),
    // The default only looks at the first row, and skips a column whose first value is missing.
    getColumnCanGlobalFilter: () => true,
  },
  Toolbar: function FilterToolbar({ table }) {
    const { t } = useLocale();
    const typed = table as unknown as ReactTable<typeof engine, RowRecord>;
    return (
      <Input type="search" aria-label={t("filterRows")} placeholder={t("filterRows")} icon={<MagnifyingGlass />} className="w-full sm:w-64"
        value={String(typed.state.globalFilter ?? "")} onChange={(event) => typed.setGlobalFilter(event.target.value)} />
    );
  },
};
