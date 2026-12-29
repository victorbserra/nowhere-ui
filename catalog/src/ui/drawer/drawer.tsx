import { X } from "@phosphor-icons/react";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";

export interface DrawerProps {
  /** One focusable element, usually a Button. */
  trigger: ReactNode;
  title: string;
  /** `bottom` is easier to reach on a phone. */
  side?: "left" | "right" | "bottom";
  size?: "normal" | "wide";
  description?: string;
  /** Buttons at the end. They stay on the screen while the content scrolls. */
  actions?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

export function Drawer({ trigger, title, side = "right", size = "normal", description, actions, open, onOpenChange, children }: DrawerProps) {
  const { t } = useLocale();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]" />
        <Dialog.Content {...(description ? {} : { "aria-describedby": undefined })} className={cn("fixed z-50 flex flex-col gap-4 overflow-y-auto border-border bg-card p-4 text-foreground", side === "bottom" ? "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-xl border-t" : cn("inset-y-0 max-w-[85vw]", size === "wide" ? "w-xl" : "w-80"), side === "left" && "left-0 border-r", side === "right" && "right-0 border-l")}>
          <div className="flex items-center justify-between gap-2">
            <div><Dialog.Title className="font-semibold">{title}</Dialog.Title>{description && <Dialog.Description className="mt-0.5 text-sm text-muted-foreground">{description}</Dialog.Description>}</div>
            <Dialog.Close asChild><Button tone="quiet" size="icon" aria-label={t("close")}><X aria-hidden /></Button></Dialog.Close>
          </div>
          {children}
          {actions && <div className="sticky -bottom-4 -mx-4 mt-auto -mb-4 flex flex-wrap justify-end gap-2 border-t border-border bg-card p-4">{actions}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
