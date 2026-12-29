import { cn } from "@/lib/cn";
import { Art } from "@/ui/image/art";

const ratios = { square: "aspect-square", portrait: "aspect-[4/5]", landscape: "aspect-[4/3]", wide: "aspect-video", banner: "aspect-[21/9]", auto: "" };

export interface ImageProps {
  /** Without it, a drawing in your colors holds the place. */
  src?: string;
  /** What the picture shows. Leave it empty only when it is decoration. */
  alt: string;
  ratio?: keyof typeof ratios;
  /** contain shows the whole picture, for logos and products. */
  fit?: "cover" | "contain";
  /** For the main picture of the page: it loads first. The others wait until they are near. */
  priority?: boolean;
  /** A line below the picture. */
  caption?: string;
  rounded?: boolean;
  /** Grows a little when the mouse is over it, or over the `group` it is in. */
  zoom?: boolean;
  /** Any text. Two pictures with different ones hold their place with different drawings. */
  seed?: string;
}

/** Holds its space before it loads, so nothing on the page jumps. */
export function Image({ src, alt, ratio = "landscape", fit = "cover", priority, caption, rounded = true, zoom, seed }: ImageProps) {
  const grows = zoom && "transition-[scale] duration-500 ease-out group-hover:scale-[1.04] hover:scale-[1.04]";
  const frame = cn("w-full overflow-hidden", ratios[ratio], rounded && "rounded-lg");
  const picture = src
    ? <div className={cn(frame, "bg-subtle")}><img src={src} alt={alt} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" className={cn("w-full", ratio !== "auto" && "h-full", fit === "cover" ? "object-cover" : "object-contain", grows)} /></div>
    : <div {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })} className={cn(frame, ratio === "auto" && "aspect-[4/3]")}><div className={cn("size-full", grows)}><Art seed={seed ?? alt} /></div></div>;
  if (!caption) return picture;
  return <figure>{picture}<figcaption className="mt-2 text-sm text-muted-foreground">{caption}</figcaption></figure>;
}
