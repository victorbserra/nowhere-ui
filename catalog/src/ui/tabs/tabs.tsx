import { Tabs as Radix } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const looks = {
  line: { list: "gap-6 border-b border-border", tab: "-mb-px border-b-2 border-transparent py-3 data-[state=active]:border-primary" },
  pills: { list: "w-fit max-w-full gap-1 rounded-lg bg-subtle p-1", tab: "rounded-md px-3 py-1.5 data-[state=active]:bg-card data-[state=active]:shadow-(--lift)" },
  cards: { list: "gap-3", tab: "panel flex-1 justify-center rounded-lg px-4 py-3 data-[state=active]:border-primary" },
};

export interface TabsProps {
  /** Names the group for screen readers. */
  label: string;
  items: { title: string; icon?: ReactNode; /** A short count after the title. */ badge?: string; content: ReactNode }[];
  look?: keyof typeof looks;
  /** The titles go on the side, when there is room. */
  vertical?: boolean;
}

/** Shows one view at a time. Not for steps, and not for content that people compare. */
export function Tabs({ label, items, look = "line", vertical }: TabsProps) {
  const { list, tab } = looks[look];
  return (
    <Radix.Root defaultValue="0" orientation={vertical ? "vertical" : "horizontal"} className={cn("@container min-w-0", vertical && "flex flex-col gap-6 md:flex-row")}>
      <Radix.List aria-label={label} className={cn("flex", vertical ? "shrink-0 flex-col gap-1 md:w-52" : cn("overflow-x-auto overflow-y-hidden", list))}>
        {items.map(({ title, icon, badge }, index) => (
          <Radix.Trigger key={title} value={String(index)} className={cn("inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground data-[state=active]:text-foreground [&_svg]:size-4", vertical ? "rounded-md px-3 py-2.5 text-start hover:bg-subtle data-[state=active]:bg-subtle" : tab)}>
            {icon && <span aria-hidden>{icon}</span>}{title}{badge && <span className="rounded-full bg-primary/12 px-1.5 text-xs text-foreground tabular-nums">{badge}</span>}
          </Radix.Trigger>
        ))}
      </Radix.List>
      {items.map(({ title, content }, index) => <Radix.Content key={title} value={String(index)} className={cn("flex min-w-0 flex-1 flex-col gap-4", !vertical && "pt-5")}>{content}</Radix.Content>)}
    </Radix.Root>
  );
}
