import { PlayIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useLocale } from "@/lib/locale";

/** YouTube and Vimeo only load after the click, so the page stays fast and nobody is tracked before that. */
function embed(src: string) {
  const { hostname, pathname, searchParams } = new URL(src, "https://local.invalid");
  const id = pathname.split("/").filter(Boolean).at(-1) ?? "";
  if (/(^|\.)youtube\.com$/.test(hostname)) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(searchParams.get("v") ?? id)}?autoplay=1`;
  if (hostname === "youtu.be") return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`;
  if (/(^|\.)vimeo\.com$/.test(hostname)) return `https://player.vimeo.com/video/${encodeURIComponent(id)}?autoplay=1&dnt=1`;
}

export function Video({ src, title, poster }: { src: string; title: string; poster?: string }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const address = embed(src);
  if (!address) return <video controls preload="none" poster={poster} aria-label={title} src={src} className="aspect-video w-full rounded-lg bg-subtle object-cover" />;
  if (open) return <iframe src={address} title={title} allow="autoplay; fullscreen; picture-in-picture" className="aspect-video w-full rounded-lg border-0" />;
  return (
    <button type="button" onClick={() => setOpen(true)} className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg bg-primary/10">
      {poster && <img src={poster} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
      <span className="relative flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-transform group-hover:scale-105"><PlayIcon aria-hidden weight="fill" className="size-4" />{t("play")}<span className="sr-only">{title}</span></span>
    </button>
  );
}
