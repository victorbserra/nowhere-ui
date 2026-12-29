import { createPaginatedRowModel, rowPaginationFeature, tableFeatures, type ReactTable } from "@tanstack/react-table";
import { useEffect } from "react";
import { Pagination } from "@/ui/pagination/pagination";
import type { RowRecord, TableFeature } from "@/ui/table/table";

const engine = tableFeatures({ rowPaginationFeature, paginatedRowModel: createPaginatedRowModel() });

export const paginate: TableFeature = {
  id: "paginate",
  engine,
  // The built-in reset also fires when a row is moved or edited, and would throw the reader back to page 1.
  options: { initialState: { pagination: { pageIndex: 0, pageSize: 10 } }, autoResetPageIndex: false },
  Footer: function PaginateFooter({ table }) {
    const typed = table as unknown as ReactTable<typeof engine, RowRecord>;
    const { pageIndex, pageSize } = typed.state.pagination;
    const { globalFilter, sorting } = typed.state as { globalFilter?: unknown; sorting?: unknown };
    const count = typed.getPrePaginatedRowModel().rows.length;
    const { setPageIndex } = typed;
    useEffect(() => { setPageIndex(0); }, [setPageIndex, globalFilter, sorting, count]);
    return <Pagination page={pageIndex + 1} pages={Math.max(1, typed.getPageCount())} onPageChange={(page) => setPageIndex(page - 1)} pageSize={pageSize} onPageSizeChange={typed.setPageSize} />;
  },
};
