// @vitest-environment jsdom
import "./setup";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { CommandMenu } from "@/blocks/command-menu";
import { useRecords } from "@/lib/records";
import { ListDetail } from "@/structures/list-detail";
import { Presence } from "@/ui/presence/presence";
import { SplitPanel } from "@/ui/split-panel/split-panel";
import { notify, Toaster } from "@/ui/toast/toast";

beforeEach(() => { localStorage.clear(); window.location.hash = ""; });
const SCREENS = [{ id: "customers", label: "Customers", href: "#/customers" }, { id: "settings", label: "Configurações", href: "#/settings" }];

test("command: Ctrl + K opens it, accents are optional, and Enter goes there", async () => {
  render(<CommandMenu screens={SCREENS} />);
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  const input = await screen.findByRole("combobox");
  fireEvent.change(input, { target: { value: "configuracoes" } });
  await waitFor(() => expect(screen.getAllByRole("option").map((item) => item.textContent)).toEqual(["Configurações"]));
  fireEvent.change(input, { target: { value: "sett" } });
  await waitFor(() => expect(screen.queryAllByRole("option")).toEqual([]));
  fireEvent.change(input, { target: { value: "conf" } });
  await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1));
  fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() => expect(window.location.hash).toBe("#/settings"));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("command: does not open over a question", () => {
  render(<><div role="alertdialog" /><CommandMenu screens={SCREENS} /></>);
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  expect(screen.queryByRole("combobox")).toBeNull();
});

test("toast: undo runs once, and a failure is told", async () => {
  render(<Toaster />);
  const run = vi.fn(async () => { throw new Error("no"); });
  act(() => notify("1 deleted", { label: "Undo", run, failed: "Could not undo" }));
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
  expect(await screen.findByText("Could not undo")).toBeTruthy();
  expect(run).toHaveBeenCalledTimes(1);
});

test("records: undo puts them back in place, keeps newer changes, and every screen sees it", async () => {
  vi.stubGlobal("fetch", async () => new Response("name\nA\nB\nC\n", { headers: { "content-type": "text/csv" } }));
  const FIELDS = { name: "text" } as const;
  const one = renderHook(() => useRecords("undo", "data/a.csv", FIELDS));
  const names = (hook: typeof one) => (hook.result.current.state.status === "ready" ? hook.result.current.state.rows.map(({ name }) => name) : []);
  await waitFor(() => expect(names(one)).toEqual(["A", "B", "C"]));
  const state = one.result.current.state;
  const [a, b] = state.status === "ready" ? state.rows : [];
  let undo = async () => {};
  await act(async () => { undo = await one.result.current.removeMany([a.rowId, b.rowId]); });
  expect(names(one)).toEqual(["C"]);
  one.unmount();
  const two = renderHook(() => useRecords("undo", "data/a.csv", FIELDS));
  await act(async () => { await two.result.current.save({ name: "New" }); });
  await act(async () => { await undo(); await undo(); });
  expect([...names(two)].sort()).toEqual(["A", "B", "C", "New"]);
  expect(names(two).slice(0, 2)).toEqual(["A", "B"]);
  vi.unstubAllGlobals();
});

test("split: opening the record keeps the list as it was, and the divider has a name", () => {
  const view = (detail?: string) => <ListDetail split={SplitPanel} list={<input aria-label="Search" />} detail={detail} detailKey={detail} />;
  const { rerender } = render(view());
  fireEvent.change(screen.getByLabelText("Search"), { target: { value: "acme" } });
  expect(screen.queryByRole("separator")).toBeNull();
  rerender(view("Record"));
  expect(screen.getByRole("separator", { name: "Resize" }).tabIndex).toBe(0);
  expect(screen.getByLabelText<HTMLInputElement>("Search").value).toBe("acme");
  expect(document.activeElement?.textContent).toBe("Record");
  rerender(view());
  expect(document.activeElement?.contains(screen.getByLabelText("Search"))).toBe(true);
});

test("presence: what leaves is removed, and the focus does not stay in it", async () => {
  const view = (detail?: string) => <ListDetail presence={Presence} list="List" detail={detail} detailKey={detail} />;
  const { rerender } = render(view());
  rerender(view("Record"));
  expect(document.activeElement?.textContent).toBe("Record");
  rerender(view());
  expect(document.activeElement?.textContent).toBe("List");
  await waitFor(() => expect(screen.queryByText("Record")).toBeNull());
});
