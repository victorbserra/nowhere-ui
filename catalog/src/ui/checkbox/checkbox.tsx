import { Check, Minus } from "@phosphor-icons/react";
import { Checkbox as Radix } from "radix-ui";
import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/cn";

export interface CheckboxProps extends ComponentProps<typeof Radix.Root> {
  /** At its side, and a click on it counts. Without it, give an `aria-label` or a label of your own. */
  label?: string;
  description?: string;
  size?: "small" | "normal";
}

/** `checked="indeterminate"` shows a dash, for "some of them". */
export function Checkbox({ className, checked, label, description, size = "normal", id, ...props }: CheckboxProps) {
  const own = useId();
  const box = (
    <Radix.Root
      id={id ?? (label ? own : undefined)}
      checked={checked}
      aria-describedby={description ? `${own}-note` : undefined}
      className={cn("grid shrink-0 place-items-center rounded-sm border border-input bg-card text-primary-foreground disabled:opacity-50 aria-invalid:border-danger data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary", size === "small" ? "size-4" : "size-5", className)}
      {...props}
    >
      <Radix.Indicator>{checked === "indeterminate" ? <Minus weight="bold" className="size-3.5" /> : <Check weight="bold" className="size-3.5" />}</Radix.Indicator>
    </Radix.Root>
  );
  if (!label) return box;
  return <div className="flex items-start gap-2.5">{box}<div className="text-sm"><label htmlFor={id ?? own}>{label}</label>{description && <p id={`${own}-note`} className="mt-0.5 text-muted-foreground">{description}</p>}</div></div>;
}
