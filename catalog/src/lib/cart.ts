import { useEffect, useState } from "react";
import { request } from "@/lib/api";
import { useStored } from "@/lib/storage";

export interface CartItem {
  /** What your server knows it by. */
  id: string;
  name: string;
  /** Only to show. The server must use its own price. */
  price: number;
  quantity: number;
  href?: string;
  image?: string;
}
const MOST = 99;
const isCart = (value: unknown): value is CartItem[] => Array.isArray(value) && value.every((item) => typeof item?.id === "string" && typeof item.name === "string" && Number.isFinite(item.price) && Number.isInteger(item.quantity) && item.quantity > 0);

/** What the person chose, kept in this browser. */
export function useCart() {
  const [stored, update] = useStored("cart", isCart);
  // The HTML of the page was made without knowing what is in the cart.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const items = ready ? stored ?? [] : [];
  function add(item: Omit<CartItem, "quantity">, quantity = 1) {
    update((current) => {
      const cart = current ?? [];
      const had = cart.find(({ id }) => id === item.id);
      return had ? cart.map((one) => (one.id === item.id ? { ...one, ...item, quantity: Math.min(MOST, one.quantity + quantity) } : one)) : [...cart, { ...item, quantity: Math.min(MOST, quantity) }];
    });
  }
  /** Zero takes it out. */
  function set(id: string, quantity: number) {
    update((current) => (current ?? []).flatMap((item) => (item.id !== id ? [item] : quantity > 0 ? [{ ...item, quantity: Math.min(MOST, Math.floor(quantity)) }] : [])));
  }
  return { ready, items, add, set, clear: () => update(() => []), count: items.reduce((sum, { quantity }) => sum + quantity, 0), total: items.reduce((sum, { price, quantity }) => sum + price * quantity, 0) };
}

/**
 * Asks your server for the payment page, and goes there. The server gets only ids and amounts: it looks up the prices, checks the stock,
 * and answers with { "url": "https://..." }. The cart stays until the server confirms the payment.
 */
export async function checkout(endpoint: string, items: CartItem[]) {
  const answer = await request<{ url?: unknown }>(endpoint, { method: "POST", body: { items: items.map(({ id, quantity }) => ({ id, quantity })) } });
  const url = typeof answer?.url === "string" ? new URL(answer.url, window.location.href) : undefined;
  if (!url || (url.protocol !== "https:" && url.origin !== window.location.origin)) throw new Error("The server did not answer with the address of the payment page");
  window.location.assign(url.href);
}
