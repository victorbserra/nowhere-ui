import { cn } from "@/lib/cn";
import { columnsOf, fitColumns } from "@/lib/look";
import { Section, type SectionFrame } from "@/layouts/section";
import { Quote } from "@/ui/quote/quote";

/** What clients said. Only real people, with their permission. */
export function Testimonials({ items, ...frame }: SectionFrame & { items: { text: string; name: string; role?: string; image?: string }[] }) {
  if (items.length === 1) return <Section width="normal" {...frame}><div className="text-xl sm:text-2xl"><Quote {...items[0]} /></div></Section>;
  return <Section {...frame}><ul className={cn("grid gap-4", columnsOf[fitColumns(items.length)])}>{items.map((item) => <li key={item.name} className="panel reveal rounded-lg p-7"><Quote {...item} /></li>)}</ul></Section>;
}
