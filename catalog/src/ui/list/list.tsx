import { ArrowRightIcon, CheckIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

const marks = { check: { icon: CheckIcon, color: "text-success" }, arrow: { icon: ArrowRightIcon, color: "text-primary" }, cross: { icon: XIcon, color: "text-danger" } };

export interface ListProps {
  items: string[];
  marker?: "bullet" | "number" | "none" | keyof typeof marks;
  /** Two columns, when there is room. */
  columns?: 1 | 2;
  /** A line between the items. */
  lines?: boolean;
}

/** Short points. Use numbers only when the order matters. */
export function List({ items, marker = "bullet", columns = 1, lines }: ListProps) {
  const Tag = marker === "number" ? "ol" : "ul";
  const mark = marker in marks ? marks[marker as keyof typeof marks] : undefined;
  return (
    <div className="@container">
      <Tag className={cn("text-foreground marker:text-primary", lines ? "divide-y divide-border *:py-2.5" : "space-y-2", columns === 2 && "gap-x-10 @lg:columns-2 *:break-inside-avoid", marker === "bullet" && "list-disc ps-5", marker === "number" && "list-decimal ps-5 marker:font-medium")}>
        {items.map((item) => <li key={item} className={cn("ps-1", mark && "flex gap-2.5 ps-0")}>{mark && <mark.icon aria-hidden weight="bold" className={cn("mt-1 size-4 shrink-0", mark.color)} />}<span>{item}</span></li>)}
      </Tag>
    </div>
  );
}
