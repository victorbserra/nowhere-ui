// @vitest-environment jsdom
import "./setup";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { SiteShell } from "@/structures/site-shell";
import { expect, test, vi } from "vitest";
import { screen } from "@/lib/lazy";
import { navigate, warm } from "@/lib/navigate";

import { renderHook, act } from "@testing-library/react";
import { useDeferredPanel } from "@/lib/use-deferred-panel";

test("Escape cancels opening without losing a pending import", async () => {
  let finish!: (value: string) => void;
  const load = vi.fn(() => new Promise<string>(resolve => { finish = resolve; }));
  const { result } = renderHook(() => useDeferredPanel(load));
  await act(async () => { result.current.setOpen(true); result.current.setOpen(true); });
  expect(result.current.loading).toBe(true);
  fireEvent.keyDown(document, { key: "Escape" });
  await act(async () => finish("ready"));
  expect(result.current.open).toBe(false);
  act(() => result.current.setOpen(true));
  expect(result.current.open).toBe(true);
  expect(load).toHaveBeenCalledOnce();
});

test("a failed panel retries on activation, or keeps the inline menu usable", async () => {
  const load = vi.fn(async () => "ready").mockRejectedValueOnce(new Error("offline"));
  const { result } = renderHook(() => useDeferredPanel(load));
  await act(async () => result.current.setOpen(true));
  expect(result.current.failed).toBe(true);
  await act(async () => result.current.setOpen(true));
  expect(result.current.panel).toBe("ready");
  expect(result.current.failed).toBe(false);
  const fallback = renderHook(() => useDeferredPanel(async () => { throw new Error("offline"); }, true));
  await act(async () => fallback.result.current.setOpen(true));
  expect(fallback.result.current.open).toBe(true);
  act(() => fallback.result.current.setOpen(false));
  expect(fallback.result.current.open).toBe(false);
});

test("preloading shares code, but a failed import can be retried", async () => {
  const load = vi.fn(async () => () => null).mockRejectedValueOnce(new Error("offline"));
  const page = screen(load);
  await expect(page.preload()).rejects.toThrow("offline");
  await Promise.all([page.preload(), page.preload()]);
  expect(load).toHaveBeenCalledTimes(2);
});

test("save-data, slow links and explicit opt-out skip speculation", () => {
  const load = vi.fn(async () => undefined);
  const stop = warm(load);
  const link = document.createElement("a");
  link.href = "/test";
  document.body.append(link);
  try {
    for (const connection of [{ saveData:true },{ effectiveType:"2g" },{ effectiveType:"slow-2g" }]) {
      Object.defineProperty(navigator, "connection", { value:connection, configurable:true });
      link.dispatchEvent(new Event("pointerover",{bubbles:true}));
    }
    Reflect.deleteProperty(navigator, "connection");
    link.dataset.noPrefetch = "";
    link.dispatchEvent(new Event("focusin",{bubbles:true}));
    expect(load).not.toHaveBeenCalled();
    delete link.dataset.noPrefetch;
    link.dispatchEvent(new Event("focusin",{bubbles:true}));
    expect(load).toHaveBeenCalledOnce();
  } finally { stop(); link.remove(); Reflect.deleteProperty(navigator,"connection"); }
});

test("the mobile menu opens on demand and returns focus when closed", async () => {
  const view = render(<SiteShell name="Shop" links={[{ text:"Home",href:"/" },{ text:"Offers",href:"/offers" }]} current="/" menu="button">Content</SiteShell>);
  const toggle = view.getByRole("button", { name:"Menu" });
  toggle.focus();
  fireEvent.click(toggle);
  const dialog = await view.findByRole("dialog", { name:"Shop" }, { timeout:5000 });
  expect(dialog.querySelector('a[href="/offers"]')).toBeTruthy();
  fireEvent.keyDown(dialog, { key:"Escape" });
  await waitFor(() => expect(document.activeElement).toBe(view.getByRole("button", { name:"Menu" })));
}, 10000);

test("hover, focus and click share one in-flight navigation", async () => {
  window.scrollTo = vi.fn();
  const load = vi.fn(async () => "page");
  const show = vi.fn();
  navigate({load, show});
  document.body.innerHTML = '<a href="/details">Details</a><main></main>';
  const a = document.querySelector("a")!;
  for (const type of ["pointerover","focusin"]) a.dispatchEvent(new Event(type,{bubbles:true}));
  a.click();
  await vi.waitFor(()=>expect(show).toHaveBeenCalledOnce());
  expect(load).toHaveBeenCalledOnce();
});
