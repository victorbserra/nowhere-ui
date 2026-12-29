// @vitest-environment jsdom
import "./setup";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { AddToCart } from "@/blocks/add-to-cart";
import { CartButton } from "@/blocks/cart-button";
import { CartView } from "@/blocks/cart-view";
import { Recover } from "@/blocks/recover";
import { SignUp } from "@/blocks/sign-up";
import { checkout, useCart } from "@/lib/cart";
import { CodeInput } from "@/ui/code-input/code-input";
import { InlineEdit } from "@/ui/inline-edit/inline-edit";
import { LoadMore } from "@/ui/load-more/load-more";
import { NumberInput } from "@/ui/number-input/number-input";
import { TagsInput } from "@/ui/tags-input/tags-input";
import { ThemeToggle } from "@/ui/theme-toggle/theme-toggle";

beforeEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });
const CHAIR = { id: "chair", name: "Chair", price: 240 };
const answer = (body: unknown) => vi.fn(async (_url: string, _options?: RequestInit) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } }));

test("cart: a product goes in, the count follows, and it can leave", async () => {
  render(<><AddToCart product="chair" name="Chair" price={240} cartHref="/cart" /><CartButton href="/cart" /><CartView endpoint="/api/checkout" shopHref="/shop" /></>);
  expect(await screen.findByText("Your cart is empty")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "More: Quantity" }));
  fireEvent.click(screen.getByRole("button", { name: "Add to cart" }));
  expect(await screen.findByRole("link", { name: "Cart: 2" })).toBeTruthy();
  expect(screen.getAllByText("$480.00").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Remove Chair" }));
  expect(await screen.findByText("Your cart is empty")).toBeTruthy();
});

test("cart: what is stored by someone else or is broken is ignored", () => {
  localStorage.setItem("nowhere:cart", JSON.stringify([{ id: "chair", name: "Chair", price: "240", quantity: -1 }]));
  const { result } = renderHook(useCart);
  expect(result.current.items).toEqual([]);
  act(() => result.current.add(CHAIR, 500));
  expect(result.current.count).toBe(99);
});

test("payment: only ids and amounts leave, and only a safe address is opened", async () => {
  const fetch = answer({ url: "http://evil.example/pay" });
  vi.stubGlobal("fetch", fetch);
  await expect(checkout("/api/checkout", [{ ...CHAIR, quantity: 2 }])).rejects.toThrow("payment page");
  expect(JSON.parse(String(fetch.mock.calls[0][1]!.body))).toEqual({ items: [{ id: "chair", quantity: 2 }] });
  vi.stubGlobal("fetch", answer({ url: "javascript:alert(1)" }));
  await expect(checkout("/api/checkout", [])).rejects.toThrow("payment page");
});

test("sign up: a short password is refused before it leaves, and then the email is asked to be checked", async () => {
  const send = vi.fn(async () => {});
  render(<SignUp title="Create an account" onSubmit={send} />);
  const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  type(/^Name/, "Ana"); type(/^Email/, "ana@example.com"); type(/^Password/, "short");
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("12"));
  expect(send).not.toHaveBeenCalled();
  type(/^Password/, "a long enough one");
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect(await screen.findByText(/ana@example.com/)).toBeTruthy();
});

test("recover: never says whether the account exists", async () => {
  render(<Recover title="Recover" onSubmit={async () => {}} />);
  fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: "who@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(await screen.findByText(/If there is an account/)).toBeTruthy();
});

test("number: stays between the limits, and forgets what is not a number", () => {
  const Demo = () => { const [value, set] = useState(1); return <NumberInput label="Amount" value={value} onValueChange={set} min={1} max={5} step={0.1} />; };
  render(<Demo />);
  const input = screen.getByRole<HTMLInputElement>("textbox");
  const type = (value: string) => { fireEvent.change(input, { target: { value } }); fireEvent.blur(input); };
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Less: Amount" }).disabled).toBe(true);
  type("99"); expect(input.value).toBe("5");
  type("abc"); expect(input.value).toBe("5");
  type("1.1"); fireEvent.click(screen.getByRole("button", { name: "More: Amount" })); expect(input.value).toBe("1.2");
});

test("code: can be pasted whole, and says when it is complete", () => {
  const done = vi.fn();
  const Demo = () => { const [value, set] = useState(""); return <CodeInput label="Code" value={value} onValueChange={set} onComplete={done} />; };
  render(<Demo />);
  fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value: "12 34-56" } });
  expect(done).toHaveBeenCalledWith("123456");
});

test("tags: no repeated ones, and Backspace takes the last", () => {
  const Demo = () => { const [value, set] = useState(["oak"]); return <><TagsInput label="Tags" value={value} onValueChange={set} /><output>{value.join("|")}</output></>; };
  render(<Demo />);
  const input = document.querySelector<HTMLInputElement>("input")!;
  fireEvent.change(input, { target: { value: "Oak, pine" } }); fireEvent.keyDown(input, { key: "Enter" });
  expect(screen.getByText("oak|pine")).toBeTruthy();
  fireEvent.keyDown(input, { key: "Backspace" });
  expect(document.querySelector("output")!.textContent).toBe("oak");
});

test("edit in place: a refusal keeps what was typed, and Escape gives up", async () => {
  render(<InlineEdit label="Name" value="Chair" onSave={async () => { throw new Error("Taken"); }} />);
  fireEvent.click(screen.getByRole("button"));
  const input = screen.getByRole<HTMLInputElement>("textbox");
  fireEvent.change(input, { target: { value: "Table" } }); fireEvent.submit(input.form!);
  expect(await screen.findByText("Taken")).toBeTruthy();
  expect(input.value).toBe("Table");
  fireEvent.keyDown(input, { key: "Escape" });
  expect(await screen.findByRole("button")).toBeTruthy();
});

test("load more: when it fails, the person can try again", async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
  render(<LoadMore more onLoad={load} />);
  fireEvent.click(screen.getByRole("button", { name: "Show more" }));
  await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
  fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
});

test("theme: the choice is kept, and the one of the device clears it", () => {
  render(<ThemeToggle />);
  fireEvent.click(screen.getByRole("button", { name: "Dark" }));
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(localStorage.getItem("nowhere:theme")).toBe('"dark"');
  fireEvent.click(screen.getByRole("button", { name: "Same as the device" }));
  expect(document.documentElement.dataset.theme).toBeUndefined();
});
