import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { useState, type ComponentProps, type MouseEvent } from "react";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,scale] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-busy:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      tone: {
        primary: "bg-primary text-primary-foreground shadow-(--lift-button) hover:bg-primary/90",
        neutral: "border border-input bg-card text-foreground shadow-(--lift-button) hover:bg-subtle",
        soft: "bg-primary/12 text-foreground hover:bg-primary/20",
        quiet: "text-foreground hover:bg-subtle",
        danger: "border border-danger bg-card text-danger hover:bg-danger/10",
        link: "text-primary underline underline-offset-4 hover:no-underline",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base",
        xl: "h-14 px-8 text-lg",
        icon: "size-10",
      },
      /** round has no corners, for calls to action. */
      shape: { normal: "", round: "rounded-full" },
      /** Takes all the width of its place. */
      full: { true: "w-full", false: "" },
    },
    defaultVariants: { tone: "neutral", size: "md", shape: "normal" },
  },
);

export interface ButtonProps extends Omit<ComponentProps<"button">, "onClick">, VariantProps<typeof button> {
  /** Renders the child element instead, for example a link that looks like a button. */
  asChild?: boolean;
  /** Blocks clicks and announces that work is in progress. Not needed when `onClick` returns a promise: the button waits for it. */
  loading?: boolean;
  /** Shown instead of the content while it waits. */
  loadingText?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => unknown;
}

export function Button({ asChild, loading, disabled, tone, size, shape, full, className, type, loadingText, onClick, children, ...props }: ButtonProps) {
  const [waiting, setWaiting] = useState(false);
  const busy = loading || waiting;
  const classes = cn(button({ tone, size, shape, full }), className);
  if (asChild) return <Slot.Root className={classes} onClick={onClick as (event: MouseEvent<HTMLElement>) => void} {...props}>{children}</Slot.Root>;
  function click(event: MouseEvent<HTMLButtonElement>) {
    const result = onClick?.(event);
    if (!(result instanceof Promise)) return;
    setWaiting(true);
    // The error still reaches whoever listens to unhandled ones: the button only stops waiting.
    void result.finally(() => setWaiting(false));
  }
  return (
    <button type={type ?? "button"} disabled={disabled || busy} aria-busy={busy || undefined} className={classes} onClick={onClick && click} {...props}>
      {busy && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />}
      {busy && loadingText ? loadingText : !(busy && size === "icon") && children}
    </button>
  );
}
