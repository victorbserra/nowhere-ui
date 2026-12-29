import { Tooltip as Radix } from "radix-ui";
import type { ReactNode } from "react";

export interface TooltipProps {
  text: string;
  /** Keys that do the same as the trigger. */
  shortcut?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  /** Milliseconds before it opens. */
  delay?: number;
  /** A small arrow that points to the trigger. */
  arrow?: boolean;
  /** Says nothing for now, and keeps the trigger. */
  disabled?: boolean;
  children: ReactNode;
}

/** Extra help only. Never hide something the reader needs inside a tooltip: touch screens do not show it. */
export function Tooltip({ text, shortcut, side = "top", align = "center", delay = 300, arrow, disabled, children }: TooltipProps) {
  return (
    <Radix.Provider delayDuration={delay}>
      <Radix.Root open={disabled ? false : undefined}>
        <Radix.Trigger asChild>{children}</Radix.Trigger>
        <Radix.Portal>
          <Radix.Content side={side} align={align} sideOffset={6} collisionPadding={8} className="z-50 max-w-64 rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background">
            {text}{shortcut && <kbd className="ms-2 font-sans opacity-70">{shortcut}</kbd>}
            {arrow && <Radix.Arrow className="fill-foreground" />}
          </Radix.Content>
        </Radix.Portal>
      </Radix.Root>
    </Radix.Provider>
  );
}
