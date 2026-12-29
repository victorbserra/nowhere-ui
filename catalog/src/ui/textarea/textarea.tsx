import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export interface TextareaProps extends ComponentProps<"textarea"> {
  /** Grows with the text, up to this many lines. After that, it scrolls. */
  maxRows?: number;
  /** Shows how much was typed. With `maxLength`, how much is allowed too. */
  counter?: boolean;
  /** Lets the person change the height. */
  resizable?: boolean;
}

export function Textarea({ maxRows, counter, resizable = true, rows = 4, className, style, ...props }: TextareaProps) {
  const field = (
    <textarea
      rows={rows}
      // Browsers without `field-sizing` keep the height of `rows`.
      style={maxRows ? { minHeight: `calc(${rows}lh + 1.125rem)`, maxHeight: `calc(${maxRows}lh + 1.125rem)`, ...style } : style}
      className={cn("w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground transition-shadow outline-none placeholder:text-muted-foreground read-only:bg-subtle focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/25 disabled:opacity-50 aria-invalid:border-danger", maxRows && "field-sizing-content", (!resizable || maxRows) && "resize-none", className)}
      {...props}
    />
  );
  if (!counter) return field;
  return <div>{field}<p className="mt-1 text-end text-xs text-muted-foreground tabular-nums">{String(props.value ?? "").length}{props.maxLength !== undefined && `/${props.maxLength}`}</p></div>;
}
