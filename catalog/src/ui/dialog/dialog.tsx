import { XIcon } from "@phosphor-icons/react";
import { Dialog as Radix } from "radix-ui";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { Icon } from "@/ui/icon/icon";

const widths = { small: "max-w-sm", normal: "max-w-md", large: "max-w-2xl", full: "max-w-5xl max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:rounded-none" };

export interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Opens it. Without one, use `open`. */
  trigger?: ReactNode;
  title: string;
  description?: string;
  /** Interrupts to ask something. Screen readers announce it at once. */
  alert?: boolean;
  icon?: ReactNode;
  /** On a phone, `full` takes the whole screen. */
  size?: "small" | "normal" | "large" | "full";
  /** Shows a button that closes it at the top. */
  closable?: boolean;
  /** Only the buttons close it: not Escape, nor a click outside. For work that would be lost. */
  persistent?: boolean;
  /** Buttons at the end. They stay on the screen while the content scrolls. */
  actions?: ReactNode;
  children?: ReactNode;
}

export function Dialog({ open, onOpenChange, trigger, title, description, alert, icon, size = "normal", closable, persistent, actions, children }: DialogProps) {
  const { t } = useLocale();
  const opener = useRef<Element | null>(null);
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Radix.Trigger asChild>{trigger}</Radix.Trigger>}
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]" />
        <Radix.Content
          role={alert ? "alertdialog" : "dialog"}
          {...(description ? {} : { "aria-describedby": undefined })}
          // A click on a notification is not a click outside.
          onInteractOutside={(event) => { if (persistent || (event.target as Element).closest("[data-sonner-toaster]")) event.preventDefault(); }}
          onEscapeKeyDown={(event) => { if (persistent) event.preventDefault(); }}
          onOpenAutoFocus={() => { opener.current = document.activeElement; }}
          onCloseAutoFocus={(event) => { event.preventDefault(); if (opener.current instanceof HTMLElement) opener.current.focus(); }}
          className={cn("fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto panel-high rounded-xl p-6 text-foreground", widths[size])}
        >
          {closable && <Radix.Close aria-label={t("close")} className="absolute end-3 top-3 grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"><XIcon aria-hidden className="size-4" /></Radix.Close>}
          <div className={cn(closable && "pe-8")}>
            {icon && <div className="mb-4"><Icon icon={icon} framed /></div>}
            <Radix.Title className="font-semibold">{title}</Radix.Title>
            {description && <Radix.Description className="mt-1 text-sm text-muted-foreground">{description}</Radix.Description>}
          </div>
          {children}
          {actions && <div className="sticky -bottom-6 -mx-6 -mb-6 flex flex-wrap justify-end gap-2 rounded-b-xl bg-card px-6 pt-2 pb-6">{actions}</div>}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
