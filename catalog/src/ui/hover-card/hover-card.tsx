import { HoverCard as Radix } from "radix-ui";
import type { ReactNode } from "react";

/** A preview of where a link goes. Touch screens do not show it, so the link must be enough on its own. */
export function HoverCard({ trigger, children }: { trigger: ReactNode; children: ReactNode }) {
  return (
    <Radix.Root openDelay={300}>
      <Radix.Trigger asChild>{trigger}</Radix.Trigger>
      <Radix.Portal><Radix.Content sideOffset={6} collisionPadding={8} className="z-50 flex w-72 flex-col gap-2 rounded-lg panel-high p-4 text-sm text-foreground">{children}</Radix.Content></Radix.Portal>
    </Radix.Root>
  );
}
