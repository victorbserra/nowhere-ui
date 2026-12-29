import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

/** Where the person is in a long page. Each `id` is the one of a section. Stays in sight when the column is tall enough. */
export function TableOfContents({ title, items }: { title?: string; items: { id: string; text: string }[] }) {
  const { t } = useLocale();
  const [current, setCurrent] = useState(items[0]?.id);
  const ids = items.map(({ id }) => id).join(" ");
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    // Only the top part of the window counts, so the section being read wins.
    const observer = new IntersectionObserver((entries) => { for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id); }, { rootMargin: "-15% 0px -70%" });
    for (const id of ids.split(" ")) { const section = document.getElementById(id); if (section) observer.observe(section); }
    return () => observer.disconnect();
  }, [ids]);
  return (
    <nav aria-label={title ?? t("onThisPage")} className="sticky top-24 text-sm">
      <p className="mb-3 font-medium text-foreground">{title ?? t("onThisPage")}</p>
      <ul className="border-s border-border">{items.map(({ id, text }) => <li key={id}><a href={`#${id}`} aria-current={id === current ? "location" : undefined} className={cn("-ms-px block border-s-2 border-transparent py-1.5 ps-4 text-muted-foreground transition-colors hover:text-foreground", id === current && "border-primary font-medium text-foreground")}>{text}</a></li>)}</ul>
    </nav>
  );
}
