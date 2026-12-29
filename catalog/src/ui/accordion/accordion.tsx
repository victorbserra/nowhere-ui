import { CaretDownIcon } from "@phosphor-icons/react";
import { Accordion as Radix } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface AccordionProps {
  items: { title: string; text: ReactNode; icon?: ReactNode }[];
  /** Keeps the others open. */
  multiple?: boolean;
  /** Starts with the first one open. */
  open?: boolean;
  look?: "lines" | "cards";
}

/** Closed answers stay in the page, so the browser search and the search engines find them. */
export function Accordion({ items, multiple, open, look = "lines" }: AccordionProps) {
  const cards = look === "cards";
  const content = items.map(({ title, text, icon }) => (
    <Radix.Item key={title} value={title} className={cards ? "panel rounded-lg px-5" : "border-b border-border"}>
      <Radix.Header><Radix.Trigger className="group flex w-full items-center gap-3 py-4 text-start font-medium text-foreground transition-colors hover:text-primary [&_svg]:size-4 [&_svg]:shrink-0">{icon && <span aria-hidden className="text-primary [&_svg]:size-5">{icon}</span>}{title}<CaretDownIcon aria-hidden className="ms-auto transition-transform duration-200 group-data-[state=open]:rotate-180" /></Radix.Trigger></Radix.Header>
      <Radix.Content forceMount className={cn("max-w-prose pb-5 leading-relaxed text-muted-foreground data-[state=closed]:hidden", icon && "ps-8")}>{text}</Radix.Content>
    </Radix.Item>
  ));
  const frame = cn("w-full", cards ? "flex flex-col gap-3" : "border-t border-border");
  const first = open ? items[0]?.title : undefined;
  return multiple ? <Radix.Root type="multiple" defaultValue={first ? [first] : []} className={frame}>{content}</Radix.Root> : <Radix.Root type="single" collapsible defaultValue={first} className={frame}>{content}</Radix.Root>;
}
