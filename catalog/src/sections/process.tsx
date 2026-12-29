import { cn } from "@/lib/cn";
import { columnsOf, fitColumns } from "@/lib/look";
import { Section, type SectionFrame } from "@/layouts/section";

/** How it works, in the order it happens. */
export function Process({ items, ...frame }: SectionFrame & { items: { title: string; text: string }[] }) {
  return (
    <Section {...frame}>
      <ol className={cn("grid gap-8", columnsOf[fitColumns(items.length)])}>
        {items.map(({ title, text }, index) => (
          <li key={title} className="reveal relative">
            <span aria-hidden className="flex items-center gap-4 font-heading text-5xl font-semibold tracking-tight text-primary/35 after:h-px after:flex-1 after:bg-border">{index + 1}</span>
            <h3 className="mt-5 font-heading text-lg font-semibold text-foreground">{title}</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
