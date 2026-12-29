import { useVirtualizer } from "@tanstack/react-virtual";
import { useRef } from "react";
import type { TableFeature } from "@/ui/table/table";

/** Renders only the rows on screen. The table gets a fixed height and scrolls inside. */
export const virtualize: TableFeature = {
  id: "virtualize",
  scrollClassName: "max-h-[32rem] overflow-y-auto [&_table]:table-fixed [&_td]:truncate",
  Body: function VirtualBody({ rows, columnCount, renderRow }) {
    const anchor = useRef<HTMLTableRowElement>(null);
    const virtualizer = useVirtualizer({
      count: rows.length,
      getScrollElement: () => anchor.current?.closest<HTMLElement>("[role=region]") ?? null,
      estimateSize: () => 45,
      getItemKey: (index) => rows[index].id,
      overscan: 10,
    });
    const items = virtualizer.getVirtualItems();
    const before = items[0]?.start ?? 0;
    const after = virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0);
    return (
      <>
        <tr ref={anchor} aria-hidden><td colSpan={columnCount} style={{ height: before, padding: 0 }} /></tr>
        {items.map((item) => renderRow(rows[item.index], item.index))}
        <tr aria-hidden><td colSpan={columnCount} style={{ height: after, padding: 0 }} /></tr>
      </>
    );
  },
  // Header is row 1 for screen readers.
  Row: ({ index, className, children }) => <tr aria-rowindex={index + 2} className={className}>{children}</tr>,
};
