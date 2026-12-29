import { EyeIcon, EyeSlashIcon, XIcon } from "@phosphor-icons/react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

const sizes = { small: "h-8 text-xs", normal: "h-10 text-sm", large: "h-12 text-base" };
const looks = {
  outline: "rounded-md border border-input px-3 focus-within:ring-3 focus-within:ring-primary/25",
  underline: "border-b border-input px-1",
  plain: "rounded-md border border-transparent px-3 hover:border-border",
};

export interface InputProps extends Omit<ComponentProps<"input">, "size" | "prefix"> {
  /** Short text before the value, such as a currency. */
  prefix?: string;
  /** Short text after the value, such as a unit. */
  suffix?: string;
  icon?: ReactNode;
  /** After the value: a button or an icon. */
  end?: ReactNode;
  size?: keyof typeof sizes;
  look?: keyof typeof looks;
  /** Shows a button that empties the field. */
  onClear?: () => void;
  /** Shapes what is typed, before it is stored. See `mask` in `lib/mask`. */
  format?: (text: string) => string;
  /** Shows how much was typed. With `maxLength`, how much is allowed too. */
  counter?: boolean;
  /** Something is being checked or looked for. */
  loading?: boolean;
}

/** A password gets a button that shows it. */
export function Input({ prefix, suffix, icon, end, size = "normal", look = "outline", onClear, format, counter, loading, type, className, onChange, ...props }: InputProps) {
  const { t } = useLocale();
  const [shown, setShown] = useState(false);
  const inner = "-me-1.5 grid size-7 shrink-0 place-items-center rounded-sm text-muted-foreground hover:text-foreground [&_svg]:size-4";
  const side = "shrink-0 text-muted-foreground [&_svg]:size-4";
  return (
    <div aria-busy={loading || undefined} className={cn("flex items-center gap-2 bg-card transition-shadow focus-within:border-primary has-aria-invalid:border-danger has-aria-invalid:ring-danger/25 has-disabled:opacity-50", looks[look], sizes[size], props.readOnly && "bg-subtle", className)}>
      {icon && <span aria-hidden className={side}>{icon}</span>}
      {prefix && <span className={side}>{prefix}</span>}
      <input
        type={type === "password" && shown ? "text" : type}
        className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
        // shortcut: when the format changes a text in its middle, the cursor goes to the end. Keep its position if long masks need it.
        onChange={(event) => { if (format) event.target.value = format(event.target.value); onChange?.(event); }}
        {...props}
      />
      {suffix && <span className={side}>{suffix}</span>}
      {counter && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{String(props.value ?? "").length}{props.maxLength !== undefined && `/${props.maxLength}`}</span>}
      {loading && <span role="status" aria-label={t("loading")} className="size-4 shrink-0 animate-spin rounded-full border-2 border-border border-t-primary" />}
      {onClear && !props.disabled && !props.readOnly && props.value !== undefined && props.value !== "" && <button type="button" aria-label={t("clear")} onClick={onClear} className={inner}><XIcon aria-hidden /></button>}
      {type === "password" && <button type="button" aria-label={t(shown ? "hidePassword" : "showPassword")} onClick={() => setShown(!shown)} className={inner}>{shown ? <EyeSlashIcon aria-hidden /> : <EyeIcon aria-hidden />}</button>}
      {end}
    </div>
  );
}
