import { cn } from "@/lib/cn";
import { columnsOf, fitColumns } from "@/lib/look";
import { Section, type SectionFrame } from "@/layouts/section";
import { Avatar } from "@/ui/avatar/avatar";
import { Link } from "@/ui/link/link";

/** The people behind it. */
export function Team({ items, ...frame }: SectionFrame & { items: { name: string; role: string; text?: string; image?: string; href?: string; linkText?: string }[] }) {
  return (
    <Section {...frame}>
      <ul className={cn("grid gap-8", columnsOf[fitColumns(items.length)])}>
        {items.map(({ name, role, text, image, href, linkText }) => (
          <li key={name} className="flex flex-col gap-4">
            <Avatar name={name} src={image} size="large" />
            <div><h3 className="font-heading text-lg font-semibold text-foreground">{name}</h3><p className="text-muted-foreground">{role}</p>{text && <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>}{href && <p className="mt-3 text-sm"><Link href={href}>{linkText ?? name}</Link></p>}</div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
