import { MagnifyingGlass } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Command, type CommandOption } from "@/ui/command/command";

export interface CommandMenuProps {
  screens: { id: string; label: string; href: string }[];
  /** More actions, after the screens. */
  options?: CommandOption[];
}

/** A real click on a link, so a form with changes can ask before leaving. */
function follow(href: string) {
  const link = document.createElement("a");
  link.href = href;
  document.body.append(link);
  link.click();
  link.remove();
}

/** Goes to any screen by name. Opens with Ctrl + K, or Cmd + K on a Mac. */
export function CommandMenu({ screens, options = [] }: CommandMenuProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
      event.preventDefault();
      // Another dialog may be waiting for an answer.
      setOpen((now) => !now && !document.querySelector('[role="dialog"], [role="alertdialog"]'));
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  return (
    <>
      <Button size="sm" aria-label={t("command")} aria-keyshortcuts="Control+K Meta+K" onClick={() => setOpen(true)}>
        <MagnifyingGlass aria-hidden />
        <kbd aria-hidden className="font-sans text-xs text-muted-foreground max-sm:hidden">{/mac|iphone|ipad/i.test(navigator.userAgent) ? "⌘K" : "Ctrl K"}</kbd>
      </Button>
      <Command open={open} onOpenChange={setOpen} options={[...screens.map(({ id, label, href }) => ({ id: `screen-${id}`, label, group: t("screens"), run: () => follow(href) })), ...options]} />
    </>
  );
}
