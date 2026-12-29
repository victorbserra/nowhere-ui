import { PlusIcon } from "@phosphor-icons/react";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";

/** A round button in the corner of the screen, with a few quick ways to act. Good for phones. */
export function SpeedDial({ label, icon, items }: { label: string; icon?: ReactNode; items: { text: string; href: string; icon: ReactNode }[] }) {
  return (
    <Popover.Root>
      <Popover.Trigger aria-label={label} className="group fixed end-5 bottom-5 z-30 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-(--lift-high) transition-[scale] hover:scale-105 active:scale-95 [&_svg]:size-6">{icon ?? <PlusIcon aria-hidden weight="bold" className="transition-[rotate] duration-200 group-data-[state=open]:rotate-45" />}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="top" align="end" sideOffset={12} aria-label={label} className="z-30 flex flex-col items-end gap-2">
          {items.map(({ text, href, icon: mark }) => <a key={text} href={href} className="panel-high flex h-11 items-center gap-3 rounded-full ps-5 pe-4 text-sm font-medium text-foreground hover:bg-subtle [&_svg]:size-5 [&_svg]:text-primary">{text}{mark}</a>)}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
