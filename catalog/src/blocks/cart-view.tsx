import { TrashIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { checkout, useCart } from "@/lib/cart";
import { useLocale } from "@/lib/locale";
import { Alert } from "@/ui/alert/alert";
import { Button } from "@/ui/button/button";
import { EmptyState } from "@/ui/empty-state/empty-state";
import { Image } from "@/ui/image/image";
import { NumberInput } from "@/ui/number-input/number-input";
import { Skeleton } from "@/ui/skeleton/skeleton";

export interface CartViewProps {
  /** Address of your server that starts the payment. Without it, nobody can pay. */
  endpoint?: string;
  /** Where to choose more. */
  shopHref: string;
  /** Said below the total: delivery, taxes, how long it takes. */
  note?: string;
}

/** What the person chose, how much it costs, and the way to pay. */
export function CartView({ endpoint, shopHref, note }: CartViewProps) {
  const { t, formatNumber } = useLocale();
  const { ready, items, set, total } = useCart();
  const [state, setState] = useState<{ busy?: boolean; problem?: string }>({});
  if (!ready) return <Skeleton className="h-72" />;
  if (!items.length) return <EmptyState title={t("cartEmpty")} description={t("cartEmptyDescription")} action={<Button asChild tone="primary"><a href={shopHref}>{t("goShopping")}</a></Button>} />;
  async function pay() {
    setState({ busy: true });
    try { await checkout(endpoint!, items); } catch (error) { setState({ problem: error instanceof Error ? error.message : String(error) }); }
  }
  return (
    <div className="@container"><div className="grid items-start gap-8 @3xl:grid-cols-[1fr_20rem] @3xl:gap-12">
      <ul className="divide-y divide-border border-y border-border">
        {items.map(({ id, name, price, quantity, href, image }) => (
          <li key={id} className="flex gap-4 py-5">
            <div className="w-20 shrink-0 sm:w-24"><Image src={image} alt="" seed={name} ratio="square" /></div>
            <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><p className="font-medium text-foreground">{href ? <a href={href} className="underline-offset-4 hover:underline">{name}</a> : name}</p><p className="mt-1 text-sm text-muted-foreground tabular-nums">{formatNumber(price, "currency")}</p></div>
              <p className="font-medium text-foreground tabular-nums">{formatNumber(price * quantity, "currency")}</p>
              <div className="flex w-full items-center justify-between gap-3"><NumberInput size="small" label={`${t("quantity")}: ${name}`} value={quantity} min={1} max={99} onValueChange={(next) => set(id, next)} /><Button size="sm" tone="quiet" aria-label={t("removeItem", { name })} onClick={() => set(id, 0)}><TrashIcon aria-hidden /></Button></div>
            </div>
          </li>
        ))}
      </ul>
      <section aria-label={t("total")} className="panel flex flex-col gap-4 rounded-xl p-6 @3xl:sticky @3xl:top-24">
        <p className="flex items-baseline justify-between gap-4 text-foreground"><span>{t("total")}</span><span className="font-heading text-3xl font-semibold tracking-tight tabular-nums">{formatNumber(total, "currency")}</span></p>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
        <Button tone="primary" size="lg" full loading={state.busy} disabled={!endpoint} onClick={pay}>{t("checkout")}</Button>
        {!endpoint && <Alert tone="warning" title={t("checkoutMissing")} />}
        {state.problem && <Alert tone="danger" title={t("submitError")}>{state.problem}</Alert>}
        <a href={shopHref} className="text-center text-sm font-medium text-primary underline-offset-4 hover:underline">{t("keepShopping")}</a>
      </section>
    </div></div>
  );
}
