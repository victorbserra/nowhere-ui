import { cn } from "@/lib/cn";
import { columnsOf, fitColumns } from "@/lib/look";
import { useLocale } from "@/lib/locale";
import { Section, type SectionFrame } from "@/layouts/section";
import { Image } from "@/ui/image/image";

/** Links to texts, newest first. `date` is YYYY-MM-DD. */
export function Articles({ items, ...frame }: SectionFrame & { items: { title: string; href: string; text?: string; date?: string; image?: string }[] }) {
  const { formatDate } = useLocale();
  return (
    <Section {...frame}>
      <ul className={cn("grid gap-x-6 gap-y-10", columnsOf[fitColumns(items.length)])}>
        {items.map(({ title, href, text, date, image }) => (
          <li key={href} className="group reveal relative">
            <Image src={image} alt="" seed={title} zoom ratio="wide" />
            {date && <time dateTime={date} className="mt-4 block text-sm text-muted-foreground">{formatDate(date)}</time>}
            <h3 className="mt-2 font-heading text-xl tracking-tight font-semibold text-balance text-foreground"><a href={href} className="group-hover:underline after:absolute after:inset-0">{title}</a></h3>
            {text && <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>}
          </li>
        ))}
      </ul>
    </Section>
  );
}
