import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { Children, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";

const widths = { small: "*:w-56", normal: "*:w-80", large: "*:w-[min(100%,40rem)]" };

/** Slides with the finger, the wheel or the buttons. It never moves by itself. */
export function Carousel({ label, size = "normal", children }: { label: string; size?: keyof typeof widths; children: ReactNode }) {
  const { t } = useLocale();
  const track = useRef<HTMLUListElement>(null);
  const move = (side: number) => track.current?.scrollBy({ left: side * track.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section aria-label={label} className="min-w-0">
      <ul ref={track} tabIndex={0} className={cn("flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 *:max-w-[85%] *:shrink-0 *:snap-start", widths[size])}>{Children.map(children, (child) => <li className="*:h-full">{child}</li>)}</ul>
      <div className="flex justify-end gap-2">
        <Button size="icon" aria-label={t("previousItems")} onClick={() => move(-1)}><ArrowLeftIcon aria-hidden /></Button>
        <Button size="icon" aria-label={t("nextItems")} onClick={() => move(1)}><ArrowRightIcon aria-hidden /></Button>
      </div>
    </section>
  );
}
