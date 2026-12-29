import { StarIcon } from "@phosphor-icons/react";
import { useLocale } from "@/lib/locale";

/** An average from 0 to 5. `count` says how many people it comes from. */
export function Rating({ value, count }: { value: number; count?: number }) {
  const { t, formatNumber } = useLocale();
  const shown = Math.min(5, Math.max(0, value));
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <span aria-hidden className="relative inline-flex text-border">
        {[0, 1, 2, 3, 4].map((n) => <StarIcon key={n} weight="fill" className="size-4 shrink-0" />)}
        <span className="absolute inset-y-0 start-0 flex overflow-hidden text-warning" style={{ width: `${shown * 20}%` }}>{[0, 1, 2, 3, 4].map((n) => <StarIcon key={n} weight="fill" className="size-4 shrink-0" />)}</span>
      </span>
      <span>{t("ratingOf", { n: formatNumber(shown) })}{count !== undefined && ` (${formatNumber(count)})`}</span>
    </div>
  );
}
