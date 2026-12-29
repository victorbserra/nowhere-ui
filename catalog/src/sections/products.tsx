import { cn } from "@/lib/cn";
import { columnsOf } from "@/lib/look";
import { useLocale } from "@/lib/locale";
import { Section, type SectionFrame } from "@/layouts/section";
import { Badge } from "@/ui/badge/badge";
import { Image } from "@/ui/image/image";

export interface Product {
  name: string;
  /** In the currency of the app. */
  price: number;
  /** The price before a discount. */
  before?: number;
  href: string;
  image?: string;
  badge?: string;
  /** One line below the name: the material, the size. */
  text?: string;
}
export interface ProductsProps extends SectionFrame {
  items: Product[];
  /** plain: only the picture and the words. cards: in boxes. */
  look?: "plain" | "cards";
  columns?: 2 | 3 | 4;
}

/** Things for sale. The checkout is at the address of each one. */
export function Products({ items, look = "plain", columns, ...frame }: ProductsProps) {
  const { formatNumber } = useLocale();
  const wide = columns ?? (items.length === 2 ? 2 : items.length % 3 === 0 && items.length < 9 ? 3 : 4);
  return (
    <Section {...frame}>
      <ul className={cn("grid gap-x-5 gap-y-10", look === "cards" && "gap-y-5", columnsOf[wide])}>
        {items.map(({ name, price, before, href, image, badge, text }) => (
          <li key={href + name} className={cn("group reveal relative min-w-0", look === "cards" && "panel overflow-hidden rounded-lg")}>
            <Image src={image} alt="" seed={name} zoom rounded={look === "plain"} ratio={wide === 2 ? "landscape" : "square"} />
            {badge && <span className="absolute top-3 start-3"><Badge look="solid">{badge}</Badge></span>}
            <div className={cn("flex items-start justify-between gap-4", look === "cards" ? "p-5" : "mt-4")}>
              <div className="min-w-0">
                <h3 className="font-medium text-foreground"><a href={href} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">{name}</a></h3>
                {text && <p className="mt-1 text-sm text-muted-foreground">{text}</p>}
              </div>
              <p className="shrink-0 text-end font-medium text-foreground tabular-nums">{formatNumber(price, "currency")}{before !== undefined && <s className="block text-sm font-normal text-muted-foreground">{formatNumber(before, "currency")}</s>}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
