import { cn } from "@/lib/cn";
import { columnsOf, fitColumns } from "@/lib/look";
import { Section, type SectionFrame } from "@/layouts/section";
import { Badge } from "@/ui/badge/badge";
import { Button } from "@/ui/button/button";
import { List } from "@/ui/list/list";

export interface Plan {
  name: string;
  /** Written as people read it: "$20" or "Free". */
  price: string;
  /** After the price: "per month". */
  period?: string;
  text?: string;
  includes: string[];
  action: string;
  href: string;
  /** Marks the one you recommend, with this text. */
  highlight?: string;
}

/** Plans side by side. */
export function Pricing({ items, ...frame }: SectionFrame & { items: Plan[] }) {
  return (
    <Section {...frame}>
      <ul className={cn("grid items-stretch gap-4", columnsOf[fitColumns(items.length)])}>
        {items.map(({ name, price, period, text, includes, action, href, highlight }) => (
          <li key={name} className={cn("panel reveal flex flex-col rounded-xl p-7", highlight && "border-primary shadow-(--lift-high) ring-1 ring-primary @4xl:-my-3 @4xl:py-10")}>
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-heading text-lg font-semibold text-foreground">{name}</h3>{highlight && <Badge tone="primary">{highlight}</Badge>}</div>
            <p className="mt-4"><span className="font-heading text-5xl font-semibold tracking-[-0.03em] text-foreground">{price}</span>{period && <span className="text-muted-foreground"> {period}</span>}</p>
            {text && <p className="mt-3 text-muted-foreground">{text}</p>}
            <div className="my-6 flex-1 text-sm"><List marker="check" items={includes} /></div>
            <Button asChild tone={highlight ? "primary" : "neutral"}><a href={href}>{action}<span className="sr-only">: {name}</span></a></Button>
          </li>
        ))}
      </ul>
    </Section>
  );
}
