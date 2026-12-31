import { Command as Cmdk } from "cmdk";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { useLocale } from "@/lib/locale";

export interface CommandOption {
  id: string;
  label: string;
  /** Name of the group it is listed under. */
  group?: string;
  icon?: ReactNode;
  /** Keys that do the same, only to be read. */
  shortcut?: string;
  /** Other words that find it. */
  words?: string[];
  run: () => void;
}

export interface CommandProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: CommandOption[];
  label?: string;
}

/** Lets people type without accents. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Every word typed must be in the name. */
const match = (_id: string, search: string, names: string[] = []) => Number(plain(search).split(/\s+/).every((word) => plain(names.join(" ")).includes(word)));

/** Finds an action by name, with the keyboard only if wanted. */
export function Command({ open, onOpenChange, options, label }: CommandProps) {
  const { t } = useLocale();
  const groups = [...new Set(options.map(({ group }) => group))];
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content aria-describedby={undefined} className="fixed top-[15dvh] left-1/2 z-50 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-lg panel-high text-foreground">
          <Dialog.Title className="sr-only">{label ?? t("command")}</Dialog.Title>
          <Cmdk label={label ?? t("command")} filter={match}>
            <Cmdk.Input placeholder={t("commandHint")} className="h-12 w-full border-b border-border bg-card px-4 text-sm outline-none placeholder:text-muted-foreground" />
            <Cmdk.List className="max-h-[50dvh] overflow-y-auto p-2">
              <Cmdk.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">{t("commandEmpty")}</Cmdk.Empty>
              {groups.map((group) => (
                <Cmdk.Group key={group ?? ""} heading={group} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground">
                  {options.filter((option) => option.group === group).map(({ id, label, icon, shortcut, words = [], run }) => (
                    <Cmdk.Item key={id} value={id} keywords={[label, ...words]} onSelect={() => { onOpenChange(false); run(); }} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-3 text-sm data-[selected=true]:bg-subtle [&_svg]:size-4 [&_svg]:text-muted-foreground">{icon}<span className="flex-1">{label}</span>{shortcut && <kbd className="font-sans text-xs text-muted-foreground">{shortcut}</kbd>}</Cmdk.Item>
                  ))}
                </Cmdk.Group>
              ))}
            </Cmdk.List>
          </Cmdk>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
