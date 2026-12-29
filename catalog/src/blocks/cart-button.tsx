import { ShoppingBagIcon } from "@phosphor-icons/react";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/locale";

/** The way to the cart, with how many things are in it. */
export function CartButton({ href }: { href: string }) {
  const { t, formatNumber } = useLocale();
  const { count } = useCart();
  return (
    <a href={href} aria-label={count ? `${t("cart")}: ${formatNumber(count)}` : t("cart")} className="relative grid size-10 place-items-center rounded-full text-foreground hover:bg-subtle">
      <ShoppingBagIcon aria-hidden className="size-5" />
      {count > 0 && <span key={count} aria-hidden className="rise absolute top-0 end-0 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] font-semibold text-primary-foreground tabular-nums">{formatNumber(count)}</span>}
    </a>
  );
}
