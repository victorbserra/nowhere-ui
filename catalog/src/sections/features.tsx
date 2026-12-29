import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { columnsOf, fitColumns } from "@/lib/look";
import { Section, type SectionFrame } from "@/layouts/section";
import { Icon } from "@/ui/icon/icon";
import { Image } from "@/ui/image/image";
import { Link } from "@/ui/link/link";

export interface FeaturesProps extends SectionFrame {
  items: { title: string; text: string; icon?: ReactNode; image?: string; href?: string; linkText?: string }[];
  /** cards: boxes. plain: no boxes. list: icon beside the text. mosaic: the first one is larger. */
  look?: "cards" | "plain" | "list" | "mosaic";
}

/** What you offer, in short points. */
export function Features({ items, look = "plain", ...frame }: FeaturesProps) {
  const boxed = look === "cards" || look === "mosaic";
  return (
    <Section {...frame}>
      <ul className={cn("grid", boxed ? "gap-4" : "gap-x-8 gap-y-10", look === "list" ? columnsOf[2] : look === "mosaic" ? "grid-cols-1 @lg:grid-cols-2 @4xl:grid-cols-3" : columnsOf[ fitColumns(items.length)])}>
        {items.map(({ title, text, icon, image, href, linkText }, index) => (
          <li key={title} className={cn("reveal flex min-w-0", look === "list" ? "gap-4" : "flex-col gap-4", boxed && "panel rounded-lg p-6", look === "mosaic" && "@4xl:min-h-64", look === "mosaic" && (index % 4 === 0 || index % 4 === 3) && "@lg:col-span-2")}>
            {image && <Image src={image} alt="" seed={title} ratio="wide" />}
            {icon && <Icon icon={icon} framed />}
            <div className={cn("min-w-0", look === "mosaic" && "mt-auto pt-6")}>
              <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
              {href && <p className="mt-4"><Link href={href} arrow>{linkText ?? title}</Link></p>}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
