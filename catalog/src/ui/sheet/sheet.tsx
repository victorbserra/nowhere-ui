import { Drawer } from "@base-ui/react/drawer";
import type { CSSProperties, ReactElement, ReactNode } from "react";

export interface SheetProps {
  /** One focusable element, usually a Button. */
  trigger: ReactElement;
  title: string;
  description?: string;
  /** Heights where it stops, such as `["20rem", 1]`. 1 is the whole screen. Without them it is as tall as its content. */
  stops?: (number | string)[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

/** Comes from the bottom and follows the finger: down closes it, and up makes it taller. Escape and a tap outside also close it. */
export function Sheet({ trigger, title, description, stops, open, onOpenChange, children }: SheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={(next) => onOpenChange?.(next)} snapPoints={stops}>
      <Drawer.Trigger render={trigger} />
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-40 bg-black/50 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex touch-none items-end justify-center">
          <Drawer.Popup style={{ "--move": "calc(var(--drawer-snap-point-offset, 0px) + var(--drawer-swipe-movement-y, 0px))" } as CSSProperties} className="relative flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl touch-none flex-col rounded-t-2xl bg-card pb-[max(0px,var(--move))] text-foreground shadow-(--lift-high) outline-none [transform:translateY(var(--move))] transition-transform duration-400 ease-[cubic-bezier(0.32,0.72,0,1)] after:absolute after:inset-x-0 after:top-full after:h-12 after:bg-card data-ending-style:pb-0 data-ending-style:[transform:translateY(100%)] data-starting-style:pb-0 data-starting-style:[transform:translateY(100%)] data-swiping:duration-0 data-swiping:select-none">
            <div className="shrink-0 px-5 pt-3 pb-4">
              <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" />
              <Drawer.Title className="font-semibold">{title}</Drawer.Title>
              {description && <Drawer.Description className="mt-1 text-sm text-muted-foreground">{description}</Drawer.Description>}
            </div>
            <Drawer.Content className="min-h-0 flex-1 touch-auto overflow-y-auto overscroll-contain px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">{children}</Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
