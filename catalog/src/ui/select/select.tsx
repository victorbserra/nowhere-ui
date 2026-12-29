import { CaretDown, Check } from "@phosphor-icons/react";
import { Select as Radix } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import type { FieldControl } from "@/ui/field/field";

const sizes = { small: "h-8 text-xs", normal: "h-10 text-sm", large: "h-12 text-base" };

export interface SelectOption {
  value: string;
  label: string;
  /** A second line, only in the open list. */
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
  /** Options with the same group stay together, under its name. */
  group?: string;
}

export interface SelectProps extends Partial<FieldControl> {
  /** Only when there is no visible label. Otherwise wrap it in a Field. */
  "aria-label"?: string;
  options: SelectOption[];
  value: string;
  onValueChange: (value: string) => void;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  /** Adds a first choice that empties the field, with this text. */
  emptyLabel?: string;
  icon?: ReactNode;
  size?: keyof typeof sizes;
  /** The options are on their way. */
  loading?: boolean;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Radix reserves the empty string for "nothing selected", so it travels as this token. */
const EMPTY = "\u0000";

/** Options in the order of their groups, each group once. */
export function grouped<T extends { group?: string }>(options: T[]): [string | undefined, T[]][] {
  const groups = new Map<string | undefined, T[]>();
  for (const option of options) groups.set(option.group, [...(groups.get(option.group) ?? []), option]);
  return [...groups];
}

export function Select({ options, value, onValueChange, placeholder, emptyLabel, icon, size = "normal", loading, name, required, disabled, className, ...control }: SelectProps) {
  const { t } = useLocale();
  const all: SelectOption[] = emptyLabel === undefined ? options : [{ value: "", label: emptyLabel }, ...options];
  const current = all.some((option) => option.value === value) ? value || EMPTY : "";
  const item = (option: SelectOption) => (
    <Radix.Item key={option.value} value={option.value || EMPTY} disabled={option.disabled} textValue={option.label} className="flex cursor-default items-center gap-2 rounded-sm px-2 py-2 text-sm text-foreground outline-none data-disabled:opacity-50 data-highlighted:bg-subtle [&_svg]:size-4 [&_svg]:shrink-0">
      {option.icon}
      <span className="flex-1"><Radix.ItemText>{option.label}</Radix.ItemText>{option.description && <span className="block text-xs text-muted-foreground">{option.description}</span>}</span>
      <Radix.ItemIndicator><Check weight="bold" aria-hidden className="size-4" /></Radix.ItemIndicator>
    </Radix.Item>
  );
  return (
    <Radix.Root value={current} onValueChange={(next) => onValueChange(next === EMPTY ? "" : next)} name={name} required={required} disabled={disabled || loading}>
      <Radix.Trigger {...control} aria-busy={loading || undefined} className={cn("inline-flex items-center gap-2 rounded-md border border-input bg-card px-3 text-start text-foreground disabled:opacity-50 aria-invalid:border-danger [&_svg]:size-4 [&_svg]:shrink-0", sizes[size], className)}>
        {icon && <span aria-hidden className="text-muted-foreground">{icon}</span>}
        <span className={cn("flex-1 truncate", !current && "text-muted-foreground")}><Radix.Value placeholder={loading ? t("loading") : placeholder ?? t("choose")} /></span>
        <Radix.Icon><CaretDown aria-hidden className="text-muted-foreground" /></Radix.Icon>
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Content position="popper" sideOffset={4} className="z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-md panel-high">
          {/* The same Enter would also press whatever gets the focus next, such as Cancel in a dialog that the choice opens. */}
          <Radix.Viewport className="p-1" onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}>
            {grouped(all).map(([group, list]) => group === undefined ? list.map(item) : (
              <Radix.Group key={group}><Radix.Label className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">{group}</Radix.Label>{list.map(item)}</Radix.Group>
            ))}
          </Radix.Viewport>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
