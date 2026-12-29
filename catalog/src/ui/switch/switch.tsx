import { Switch as Radix } from "radix-ui";
import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/cn";

export interface SwitchProps extends ComponentProps<typeof Radix.Root> {
  /** A line of settings: the text at the start and the switch at the end. Without it, give an `aria-label` or a label of your own. */
  label?: string;
  description?: string;
  size?: "small" | "normal";
  /** The change is being saved. */
  loading?: boolean;
}

/** Takes effect as an on or off state. Inside a form, it is saved with the other fields. */
export function Switch({ className, label, description, size = "normal", loading, disabled, id, ...props }: SwitchProps) {
  const own = useId();
  const small = size === "small";
  const control = (
    <Radix.Root id={id ?? (label ? own : undefined)} disabled={disabled || loading} aria-busy={loading || undefined} aria-describedby={description ? `${own}-note` : undefined} className={cn("inline-flex shrink-0 items-center rounded-full border border-input bg-card p-0.5 transition-colors disabled:opacity-50 aria-invalid:border-danger data-[state=checked]:border-primary data-[state=checked]:bg-primary", small ? "h-5 w-9" : "h-6 w-11", className)} {...props}>
      <Radix.Thumb className={cn("rounded-full bg-input transition-transform data-[state=checked]:bg-primary-foreground", small ? "size-3.5 data-[state=checked]:translate-x-4 rtl:data-[state=checked]:-translate-x-4" : "size-4.5 data-[state=checked]:translate-x-5 rtl:data-[state=checked]:-translate-x-5", loading && "animate-pulse")} />
    </Radix.Root>
  );
  if (!label) return control;
  return <div className="flex items-start justify-between gap-4"><div className="text-sm"><label htmlFor={id ?? own} className="font-medium">{label}</label>{description && <p id={`${own}-note`} className="mt-0.5 text-muted-foreground">{description}</p>}</div>{control}</div>;
}
