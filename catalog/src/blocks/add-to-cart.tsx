import { CheckIcon, ShoppingBagIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { NumberInput } from "@/ui/number-input/number-input";

export interface AddToCartProps {
  /** What your server knows the product by. */
  product: string;
  name: string;
  price: number;
  image?: string;
  /** Address of its page, to come back from the cart. */
  href?: string;
  label?: string;
  /** Page of the cart. */
  cartHref?: string;
  /** Nothing left to sell. */
  soldOut?: boolean;
}

/** Puts a product in the cart, and says that it did. */
export function AddToCart({ product, name, price, image, href, label, cartHref, soldOut }: AddToCartProps) {
  const { t } = useLocale();
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  const [state, setState] = useState<"idle" | "added" | "failed">("idle");
  function add() {
    try { cart.add({ id: product, name, price, image, href }, quantity); setState("added"); } catch { setState("failed"); }
  }
  if (soldOut) return <p className="font-medium text-muted-foreground">{t("soldOut")}</p>;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-stretch gap-3">
        <NumberInput label={t("quantity")} value={quantity} onValueChange={(next) => setQuantity(Math.floor(next))} min={1} max={99} />
        <Button tone="primary" className="min-w-48 flex-1" onClick={add}>{state === "added" ? <CheckIcon aria-hidden /> : <ShoppingBagIcon aria-hidden />}{label ?? t("addToCart")}</Button>
      </div>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">{state === "added" && <>{t("addedToCart")}{cartHref && <> <a href={cartHref} className="font-medium text-primary underline underline-offset-4">{t("seeCart")}</a></>}</>}{state === "failed" && <span className="text-danger">{t("submitError")}</span>}</p>
    </div>
  );
}
