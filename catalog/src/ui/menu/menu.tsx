import { CaretRightIcon, CheckIcon } from "@phosphor-icons/react";
import { ContextMenu, DropdownMenu } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface MenuItem {
  title: string;
  /** A place to go. Without it, use `run`. */
  href?: string;
  run?: () => void;
  icon?: ReactNode;
  danger?: boolean;
  description?: string;
  /** Keys that do the same, only to be read. */
  shortcut?: string;
  disabled?: boolean;
  /** An option that is on or off. `run` changes it, and the menu stays open. */
  checked?: boolean;
  /** Items with the same group stay together, under its name. */
  group?: string;
  /** A line before it. */
  line?: boolean;
  /** Opens another menu at the side. One level is enough. */
  items?: MenuItem[];
}

export interface MenuProps {
  trigger: ReactNode;
  items: MenuItem[];
  /** `right-click` opens where the pointer is, or with a long touch. Offer the same actions in another place too. */
  on?: "click" | "right-click";
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  /** First lines, such as who is signed in. */
  header?: ReactNode;
}

const box = "z-50 min-w-44 overflow-y-auto rounded-lg panel-high p-1 text-foreground";
const look = (danger?: boolean) => cn("flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-sm outline-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-subtle data-[state=open]:bg-subtle [&_svg]:size-4 [&_svg]:shrink-0", danger ? "text-danger" : "text-foreground");

/** Both kinds have the same parts in Radix. */
function Items({ items, kit }: { items: MenuItem[]; kit: typeof DropdownMenu }) {
  const groups = new Map<string, MenuItem[]>();
  for (const item of items) groups.set(item.group ?? "", [...(groups.get(item.group ?? "") ?? []), item]);
  const one = ({ title, href, run, icon, danger, description, shortcut, disabled, checked, line, items: more }: MenuItem) => {
    const inside = <>{icon}<span className="flex-1">{title}{description && <span className="block text-xs text-muted-foreground">{description}</span>}</span>{shortcut && <kbd className="font-sans text-xs text-muted-foreground">{shortcut}</kbd>}</>;
    const common = { disabled, className: look(danger) };
    return (
      <div key={title} role="none">
        {line && <kit.Separator className="-mx-1 my-1 h-px bg-border" />}
        {more ? <kit.Sub><kit.SubTrigger {...common}>{inside}<CaretRightIcon aria-hidden className="rtl:rotate-180" /></kit.SubTrigger><kit.Portal><kit.SubContent sideOffset={4} collisionPadding={8} className={box}><Items items={more} kit={kit} /></kit.SubContent></kit.Portal></kit.Sub>
          : checked !== undefined ? <kit.CheckboxItem checked={checked} onCheckedChange={run} onSelect={(event) => event.preventDefault()} {...common}>{inside}<span className="size-4"><kit.ItemIndicator><CheckIcon aria-hidden weight="bold" /></kit.ItemIndicator></span></kit.CheckboxItem>
          : href ? <kit.Item asChild {...common}><a href={href}>{inside}</a></kit.Item>
          : <kit.Item onSelect={run} {...common}>{inside}</kit.Item>}
      </div>
    );
  };
  return [...groups].map(([group, list]) => group
    ? <kit.Group key={group} aria-label={group}><kit.Label className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">{group}</kit.Label>{list.map(one)}</kit.Group>
    : list.map(one));
}

/** Actions about one thing, behind one button or a right click. */
export function Menu({ trigger, items, on = "click", side = "bottom", align = "start", header }: MenuProps) {
  const top = header && <div className="border-b border-border px-3 pt-1.5 pb-2 text-sm">{header}</div>;
  if (on === "right-click") return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>{trigger}</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content collisionPadding={8} className={cn(box, "max-h-(--radix-context-menu-content-available-height)")}>{top}<Items items={items} kit={ContextMenu as unknown as typeof DropdownMenu} /></ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content side={side} align={align} sideOffset={4} collisionPadding={8} className={cn(box, "max-h-(--radix-dropdown-menu-content-available-height)")}>{top}<Items items={items} kit={DropdownMenu} /></DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
