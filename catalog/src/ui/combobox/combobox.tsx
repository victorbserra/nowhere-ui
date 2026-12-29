import { CaretUpDownIcon, CheckIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { Command } from "cmdk";
import { Popover } from "radix-ui";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

export interface ComboboxOption {
  value: string;
  label: string;
  /** A second line. The search finds it too. */
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
  /** Options with the same group stay together, under its name. */
  group?: string;
}

interface Common {
  options: ComboboxOption[];
  placeholder?: string;
  /** Shows a button that empties the field. */
  clearable?: boolean;
  /** The options are on their way. */
  loading?: boolean;
  /** Called while typing, to get the options from a server. Then nothing is filtered here. */
  onSearch?: (text: string) => void;
  /** Offers to create what was typed and not found. Add it to `options` too. */
  onCreate?: (text: string) => void;
  /** Last line of the open list, such as a link to manage the options. */
  footer?: ReactNode;
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

export type ComboboxProps = Common & (
  | { multiple?: false; value: string; onValueChange: (value: string) => void }
  /** Several values, each with a button that takes it out. */
  | { multiple: true; value: string[]; onValueChange: (value: string[]) => void; /** The most that can be chosen. */ max?: number }
);

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const row = "flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-sm data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[selected=true]:bg-subtle [&_svg]:size-4 [&_svg]:shrink-0";

/** One value from a long list, or several, found by typing. For one of up to about ten options, use select. */
export function Combobox(props: ComboboxProps) {
  const { options, placeholder, clearable, loading, onSearch, onCreate, footer, disabled, className } = props;
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const chosen = props.multiple ? props.value : props.value ? [props.value] : [];
  const full = props.multiple === true && props.max !== undefined && chosen.length >= props.max;
  // Options that come from a server change with the search, and what was chosen still needs its name.
  const names = useRef(new Map<string, string>());
  for (const option of options) names.current.set(option.value, option.label);
  const nameOf = (value: string) => names.current.get(value) ?? value;

  const search = useRef(onSearch);
  search.current = onSearch;
  useEffect(() => {
    if (!open || !search.current) return;
    const wait = setTimeout(() => search.current?.(text.trim()), text ? 250 : 0);
    return () => clearTimeout(wait);
  }, [open, text]);

  function change(open: boolean) { setOpen(open); if (!open) setText(""); }
  function pick(value: string) {
    if (props.multiple) props.onValueChange(chosen.includes(value) ? chosen.filter((one) => one !== value) : [...chosen, value]);
    else { props.onValueChange(value); change(false); }
  }
  function empty() {
    if (props.multiple) props.onValueChange([]); else props.onValueChange("");
    trigger.current?.focus();
  }

  const groups = new Map<string, ComboboxOption[]>();
  for (const option of options) groups.set(option.group ?? "", [...(groups.get(option.group ?? "") ?? []), option]);
  const item = (option: ComboboxOption) => {
    const on = chosen.includes(option.value);
    return (
      <Command.Item key={option.value} value={option.value} keywords={[option.label, option.description ?? ""]} disabled={option.disabled || (full && !on)} onSelect={() => pick(option.value)} className={row}>
        {option.icon}
        <span className="min-w-0 flex-1">{option.label}{option.description && <span className="block text-xs text-muted-foreground">{option.description}</span>}</span>
        {on && <><CheckIcon aria-hidden weight="bold" /><span className="sr-only">{t("chosen")}</span></>}
      </Command.Item>
    );
  };
  const typed = text.trim();
  const canCreate = onCreate && typed && !full && !options.some((option) => plain(option.label) === plain(typed));

  return (
    <Popover.Root open={open} onOpenChange={change}>
      <Popover.Anchor asChild>
        <div className={cn("relative flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-md border border-input bg-card text-sm text-foreground has-aria-invalid:border-danger has-disabled:opacity-50", props.multiple && chosen.length > 0 && "p-1.5", className)}>
          {props.multiple && chosen.map((value) => (
            <span key={value} className="inline-flex max-w-full items-center rounded-sm bg-primary/12 ps-2">
              <span className="truncate">{nameOf(value)}</span>
              <button type="button" disabled={disabled} aria-label={t("removeItem", { name: nameOf(value) })} onClick={() => { pick(value); trigger.current?.focus(); }} className="grid size-6 shrink-0 place-items-center text-muted-foreground hover:text-foreground"><XIcon aria-hidden className="size-3" /></button>
            </span>
          ))}
          <Popover.Trigger ref={trigger} role="combobox" aria-expanded={open} disabled={disabled} id={props.id} aria-label={props["aria-label"]} aria-describedby={props["aria-describedby"]} aria-invalid={props["aria-invalid"]} className={cn("flex min-w-16 flex-1 items-center justify-between gap-2 rounded-md text-start", props.multiple && chosen.length > 0 ? "h-7 px-1.5" : "h-9.5 px-3")}>
            <span className={cn("truncate", (props.multiple || !chosen.length) && "text-muted-foreground")}>{props.multiple ? (chosen.length ? "" : placeholder ?? t("choose")) : chosen.length ? nameOf(chosen[0]) : placeholder ?? t("choose")}</span>
            <CaretUpDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </Popover.Trigger>
          {clearable && !disabled && chosen.length > 0 && <button type="button" aria-label={t("clear")} onClick={empty} className="me-1.5 grid size-7 shrink-0 place-items-center text-muted-foreground hover:text-foreground"><XIcon aria-hidden className="size-4" /></button>}
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={4} collisionPadding={8} className="z-50 w-(--radix-popover-trigger-width) min-w-52 overflow-hidden rounded-lg panel-high text-foreground">
          <Command label={props["aria-label"] ?? t("choose")} defaultValue={chosen[0]} shouldFilter={!onSearch} filter={(_value, search, words = []) => Number(plain(words.join(" ")).includes(plain(search)))}>
            <Command.Input value={text} onValueChange={setText} placeholder={t("search")} className="h-10 w-full border-b border-border bg-card px-3 text-sm outline-none placeholder:text-muted-foreground" />
            <Command.List aria-multiselectable={props.multiple || undefined} aria-busy={loading || undefined} className="max-h-64 overflow-y-auto p-1">
              {loading
                ? <Command.Loading><p className="px-3 py-4 text-center text-sm text-muted-foreground">{t("loading")}</p></Command.Loading>
                : !canCreate && <Command.Empty className="px-3 py-4 text-center text-sm text-muted-foreground">{t("commandEmpty")}</Command.Empty>}
              {!loading && [...groups].map(([group, list]) => group ? <Command.Group key={group} heading={group} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground">{list.map(item)}</Command.Group> : list.map(item))}
              {canCreate && <Command.Item forceMount value={`create ${typed}`} onSelect={() => { onCreate(typed); pick(typed); setText(""); }} className={row}><PlusIcon aria-hidden />{t("createOption", { name: typed })}</Command.Item>}
            </Command.List>
            {footer && <div className="border-t border-border px-3 py-2 text-sm">{footer}</div>}
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
