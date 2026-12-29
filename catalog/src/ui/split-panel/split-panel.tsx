import { Group, Panel, Separator, useDefaultLayout } from "react-resizable-panels";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import type { SplitPanelProps } from "@/lib/parts";

/** Some browsers refuse storage. The sizes are then only kept until the page closes. */
const storage = {
  getItem: (key: string) => { try { return localStorage.getItem(key); } catch { return null; } },
  setItem: (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* nothing to do */ } },
};

/** Two areas with a divider that moves with the mouse, a finger or the arrow keys. */
export function SplitPanel({ id, start, end, fill }: SplitPanelProps) {
  const { t } = useLocale();
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({ id, panelIds: ["start", "end"], storage, onlySaveAfterUserInteractions: true });
  const style = fill ? undefined : { overflow: "visible" };
  return (
    <Group id={id} defaultLayout={end ? defaultLayout : undefined} onLayoutChanged={onLayoutChanged} style={fill ? undefined : { overflow: "visible", height: "auto" }} className={cn(end && "max-lg:[&>[data-panel]:first-child]:hidden! max-lg:[&>[data-panel]:last-child]:basis-full!")}>
      <Panel id="start" minSize="30%" style={style}>{start}</Panel>
      {end && (
        <>
          <Separator aria-label={t("resize")} className="group flex w-6 items-stretch justify-center max-lg:hidden">
            <span aria-hidden className="w-px bg-border group-hover:w-0.5 group-hover:bg-primary group-data-[separator=active]:w-0.5 group-data-[separator=active]:bg-primary" />
          </Separator>
          <Panel id="end" defaultSize={defaultLayout ? `${defaultLayout.end}%` : "38%"} minSize="25%" style={style}>{end}</Panel>
        </>
      )}
    </Group>
  );
}
