import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DotsSixVertical } from "@phosphor-icons/react";
import { createContext, use } from "react";
import { useLocale } from "@/lib/locale";
import type { TableFeature } from "@/ui/table/table";

const HandleContext = createContext<Pick<ReturnType<typeof useSortable>, "attributes" | "listeners" | "setActivatorNodeRef"> | null>(null);

/**
 * Reorders rows with the mouse, touch or keyboard: Space picks up, arrows move, Space drops, Esc cancels.
 * Needs `onRowsChange`. Does not work together with `sort`, which would undo the new order.
 */
export const drag: TableFeature = {
  id: "drag",
  Frame: function DragFrame({ table, onRowsChange, children }) {
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, scrollBehavior: "auto" }));
    function drop({ active, over }: DragEndEvent) {
      if (!over || active.id === over.id) return;
      // Moves inside the full list, so hidden rows (search, other pages) keep their place.
      const rows = table.getCoreRowModel().rows;
      const at = (id: unknown) => rows.findIndex((row) => row.id === id);
      onRowsChange?.(arrayMove(rows, at(active.id), at(over.id)).map((row) => row.original));
    }
    return (
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
        <SortableContext items={table.getRowModel().rows.map((row) => row.id)} strategy={verticalListSortingStrategy}>{children}</SortableContext>
      </DndContext>
    );
  },
  Leading: {
    Head: () => null,
    Cell: function DragHandle() {
      const { t } = useLocale();
      const handle = use(HandleContext);
      return (
        <button type="button" ref={handle?.setActivatorNodeRef} {...handle?.attributes} {...handle?.listeners} aria-label={t("dragRow")} className="grid size-8 touch-none place-items-center rounded-sm text-muted-foreground hover:text-foreground">
          <DotsSixVertical aria-hidden weight="bold" className="size-4" />
        </button>
      );
    },
  },
  Row: function DragRow({ row, className, children }) {
    const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } = useSortable({ id: row.id });
    return (
      <tr ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={isDragging ? `${className} relative z-10 bg-card shadow-lg` : className}>
        <HandleContext value={{ attributes, listeners, setActivatorNodeRef }}>{children}</HandleContext>
      </tr>
    );
  },
};
