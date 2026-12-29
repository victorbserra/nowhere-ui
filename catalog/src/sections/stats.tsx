import { cn } from "@/lib/cn";
import { columnsOf, fitColumns } from "@/lib/look";
import { Section, type SectionFrame } from "@/layouts/section";

/** Numbers about you that do not come from data. Say what each one is, and since when. */
export function Stats({ items, ...frame }: SectionFrame & { items: { value: string; label: string }[] }) {
  return (
    <Section {...frame}>
      <dl className={cn("grid gap-8", columnsOf[fitColumns(items.length)])}>
        {items.map(({ value, label }) => <div key={label} className="flex flex-col-reverse justify-end border-t border-border pt-5"><dt className="mt-1 text-muted-foreground">{label}</dt><dd className="font-heading text-5xl font-semibold tracking-[-0.03em] text-foreground tabular-nums">{value}</dd></div>)}
      </dl>
    </Section>
  );
}
