import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { Section, type SectionFrame } from "@/layouts/section";
import { Badge } from "@/ui/badge/badge";
import { Image } from "@/ui/image/image";
import { List } from "@/ui/list/list";

export interface ProductDetailProps extends Pick<SectionFrame, "id" | "tone" | "space"> {
  name: string;
  /** In the currency of the app. */
  price: number;
  before?: number;
  badge?: string;
  description?: string;
  images?: { alt: string; src?: string }[];
  /** Facts that help to decide: size, material, delivery time. */
  points?: string[];
  /** How to buy: usually an add-to-cart. */
  children?: ReactNode;
}

/** One product: pictures at one side, and at the other what it is, how much it costs and how to buy. */
export function ProductDetail({ name, price, before, badge, description, images = [], points = [], children, ...frame }: ProductDetailProps) {
  const { formatNumber } = useLocale();
  const [shown, setShown] = useState(0);
  const picture = images[shown] ?? images[0] ?? { alt: name };
  return (
    <Section {...frame}>
      <div className="grid gap-10 @3xl:grid-cols-[6fr_5fr] @3xl:gap-16">
        <div className="min-w-0">
          <Image src={picture.src} alt={picture.alt} ratio="square" priority />
          {images.length > 1 && <ul className="mt-3 flex gap-3 overflow-x-auto p-1">{images.map(({ alt, src }, index) => <li key={alt} className="w-20 shrink-0"><button type="button" aria-label={alt} aria-pressed={index === shown} onClick={() => setShown(index)} className={cn("block w-full rounded-lg opacity-70 transition-opacity hover:opacity-100", index === shown && "opacity-100 ring-2 ring-primary ring-offset-2 ring-offset-background")}><Image src={src} alt="" seed={alt} ratio="square" /></button></li>)}</ul>}
        </div>
        <div className="flex min-w-0 flex-col gap-6 @3xl:sticky @3xl:top-24 @3xl:self-start">
          <div>
            {badge && <p className="mb-3"><Badge tone="primary">{badge}</Badge></p>}
            <h1 className="font-heading text-4xl leading-[1.08] font-semibold tracking-[-0.02em] text-balance text-foreground sm:text-5xl">{name}</h1>
            <p className="mt-4 text-2xl text-foreground tabular-nums">{formatNumber(price, "currency")}{before !== undefined && <s className="ms-3 text-lg text-muted-foreground">{formatNumber(before, "currency")}</s>}</p>
          </div>
          {description && <p className="text-lg leading-relaxed text-pretty text-muted-foreground">{description}</p>}
          {children}
          {points.length > 0 && <div className="border-t border-border pt-6"><List items={points} marker="check" /></div>}
        </div>
      </div>
    </Section>
  );
}
