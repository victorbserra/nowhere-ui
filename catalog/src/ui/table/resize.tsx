import { columnSizingFeature, tableFeatures, type ReactTable } from "@tanstack/react-table";
import { useLocale } from "@/lib/locale";
import type { RowRecord, TableFeature } from "@/ui/table/table";

const engine = tableFeatures({ columnSizingFeature });
const MIN = 64;

/** Drag the edge of a heading, or focus it and use the arrows. A double click goes back. */
export const resize: TableFeature = {
  id: "resize",
  engine,
  scrollClassName: "[&_table]:table-fixed [&_td]:truncate",
  Heading: function ResizeHeading({ table, columnId, children }) {
    const { t } = useLocale();
    const typed = table as unknown as ReactTable<typeof engine, RowRecord>;
    const set = (width: number) => typed.setColumnSizing((sizes) => ({ ...sizes, [columnId]: Math.max(MIN, Math.round(width)) }));
    const width = (handle: HTMLElement) => handle.closest("th")!.offsetWidth;
    const forward = (handle: HTMLElement) => (getComputedStyle(handle).direction === "rtl" ? -1 : 1);
    return (
      <>
        <span className="block truncate">{children}</span>
        <button
          type="button" aria-label={t("resizeColumn", { name: table.getColumn(columnId)!.columnDef.header as string })}
          onDoubleClick={() => typed.setColumnSizing(({ [columnId]: _gone, ...rest }) => rest)}
          onKeyDown={(event) => { const step = { ArrowLeft: -16, ArrowRight: 16 }[event.key]; if (step) { event.preventDefault(); set(width(event.currentTarget) + step * forward(event.currentTarget)); } }}
          onPointerDown={(event) => {
            const handle = event.currentTarget;
            const [from, start, side] = [event.clientX, width(handle), forward(handle)];
            handle.setPointerCapture(event.pointerId);
            const move = (next: PointerEvent) => set(start + (next.clientX - from) * side);
            handle.addEventListener("pointermove", move);
            handle.addEventListener("lostpointercapture", () => handle.removeEventListener("pointermove", move), { once: true });
          }}
          className="absolute inset-y-0 end-0 w-3 cursor-col-resize touch-none after:absolute after:inset-y-2 after:end-0 after:w-px after:bg-border hover:after:w-0.5 hover:after:bg-primary"
        />
      </>
    );
  },
};
