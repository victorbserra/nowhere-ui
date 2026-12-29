import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const badge = cva("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap [&_svg]:size-3.5", {
  variants: {
    tone: {
      neutral: "[--tone:var(--muted-foreground)]",
      primary: "[--tone:var(--primary)]",
      success: "[--tone:var(--success)]",
      warning: "[--tone:var(--warning)]",
      danger: "[--tone:var(--danger)]",
    },
    look: {
      soft: "border-transparent bg-[color-mix(in_oklab,var(--tone)_14%,var(--card))] text-foreground",
      outline: "border-[color-mix(in_oklab,var(--tone)_55%,transparent)] text-foreground",
      solid: "border-transparent bg-foreground text-background",
    },
  },
  defaultVariants: { tone: "neutral", look: "soft" },
});

export interface BadgeProps extends ComponentProps<"span">, VariantProps<typeof badge> {
  /** A colored point before the text, for states. */
  dot?: boolean;
}

/** Color is never the only signal: the text has to say the state too. */
export function Badge({ tone, look, dot, className, children, ...props }: BadgeProps) {
  return <span className={cn(badge({ tone, look }), className)} {...props}>{dot && <span aria-hidden className="size-1.5 rounded-full bg-(--tone)" />}{children}</span>;
}
