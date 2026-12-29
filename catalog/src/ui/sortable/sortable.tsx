import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DotsSixVerticalIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

export interface SortableProps<T> {
  /** Names the list for screen readers. */
  label: string;
  items: T[];
  /** A stable, unique id. Never the position. */
  getId: (item: T) => string;
  /** How the item is called when it is moved with the keyboard. */
  getName: (item: T) => string;
  onItemsChange: (items: T[]) => void;
  render: (item: T) => ReactNode;
}

function Line({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  const { t } = useLocale();
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn("panel flex items-center gap-2 rounded-lg p-2 pe-4", isDragging && "relative z-10 shadow-(--lift-high)")}>
      <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={t("moveItem", { name })} className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-sm text-muted-foreground hover:text-foreground"><DotsSixVerticalIcon aria-hidden weight="bold" className="size-4" /></button>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

/** A list the person puts in order with mouse, touch or keyboard: Space picks up, arrows move, Space drops, Escape gives up. */
export function Sortable<T>({ label, items, getId, getName, onItemsChange, render }: SortableProps<T>) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const ids = items.map(getId);
  function drop({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) onItemsChange(arrayMove(items, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul aria-label={label} className="flex flex-col gap-2">{items.map((item, index) => <Line key={ids[index]} id={ids[index]} name={getName(item)}>{render(item)}</Line>)}</ul>
      </SortableContext>
    </DndContext>
  );
}
