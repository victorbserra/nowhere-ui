import { Popover as Radix } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface PopoverProps {
  /** One focusable element, usually a Button. */
  trigger: ReactNode;
  /** Names the panel for screen readers. */
  label: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  /** A small arrow that points to the trigger. */
  arrow?: boolean;
  className?: string;
  children: ReactNode;
}

export function Popover({ trigger, label, open, onOpenChange, side = "bottom", align = "start", arrow, className, children }: PopoverProps) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Trigger asChild>{trigger}</Radix.Trigger>
      <Radix.Portal>
        <Radix.Content aria-label={label} side={side} align={align} sideOffset={4} collisionPadding={8} className={cn("z-50 max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1rem)] overflow-auto rounded-lg panel-high p-3 text-foreground", className)}>
          {children}
          {arrow && <Radix.Arrow className="fill-card" />}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
