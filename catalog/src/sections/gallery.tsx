import { cn } from "@/lib/cn";
import { columnsOf } from "@/lib/look";
import { Section, type SectionFrame } from "@/layouts/section";
import { Image } from "@/ui/image/image";

/** Pictures of places, work or products. */
export function Gallery({ items, columns = 3, ...frame }: SectionFrame & { items: { alt: string; src?: string; caption?: string }[]; columns?: 2 | 3 | 4 }) {
  return <Section {...frame}><ul className={cn("grid gap-4", columnsOf[columns])}>{items.map((item) => <li key={item.src ?? item.alt} className="reveal"><Image zoom {...item} /></li>)}</ul></Section>;
}
