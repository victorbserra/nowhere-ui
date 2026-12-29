import { Section, type SectionFrame } from "@/layouts/section";
import { Marquee } from "@/ui/marquee/marquee";

/** Who already works with you. Without an image, the name is written. */
export function Logos({ items, moving, space = "small", ...frame }: SectionFrame & { items: { name: string; image?: string }[]; moving?: boolean }) {
  const logos = items.map(({ name, image }) => image
    ? <img key={name} src={image} alt={name} loading="lazy" className="h-8 w-auto shrink-0 object-contain" />
    : <span key={name} className="shrink-0 font-heading text-lg font-semibold whitespace-nowrap text-muted-foreground">{name}</span>);
  return <Section space={space} {...frame}>{moving ? <Marquee>{logos}</Marquee> : <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">{logos}</div>}</Section>;
}
