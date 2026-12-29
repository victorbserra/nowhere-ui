// @vitest-environment jsdom
import "./setup";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import items from "../catalog/items.json";
import { FilterBar, filterRows, type FilterValues } from "@/blocks/filter-bar";
import { cn } from "@/lib/cn";
import { toCsv } from "@/lib/csv";
import { byGroup, byMonth, measure, mergeOrder, parseCsv } from "@/lib/data";
import { LocaleProvider } from "@/lib/locale";
import { Metric } from "@/ui/metric/metric";
import { previousPeriod } from "@/ui/period/period";
import { columns } from "@/ui/table/columns";
import { drag } from "@/ui/table/drag";
import { expand } from "@/ui/table/expand";
import { exportCsv } from "@/ui/table/export";
import { filter } from "@/ui/table/filter";
import { group } from "@/ui/table/group";
import { paginate } from "@/ui/table/paginate";
import { pin } from "@/ui/table/pin";
import { resize } from "@/ui/table/resize";
import { select } from "@/ui/table/select";
import { sort } from "@/ui/table/sort";
import { stack } from "@/ui/table/stack";
import { summary } from "@/ui/table/summary";
import { Table, type TableColumn, type TableFeature } from "@/ui/table/table";
import { virtualize } from "@/ui/table/virtualize";

type Order = { id: string; customer: string; amount: number | null };
const ROWS: Order[] = [
  { id: "a", customer: "Zoë", amount: 9 }, { id: "b", customer: "acme", amount: null }, { id: "c", customer: "Bruno", amount: 100 },
  ...Array.from({ length: 12 }, (_, i) => ({ id: `n${i}`, customer: `Client ${i + 1}`, amount: 20 + i })),
];
const COLUMNS: TableColumn<Order>[] = [{ id: "customer", label: "Customer" }, { id: "amount", label: "Amount", format: "number" }];
const ALL: Record<string, TableFeature> = { sort, filter, paginate, select, drag, virtualize, export: exportCsv, columns, expand, group, summary, resize, pin, stack };
const show = (features: TableFeature[], rows = ROWS) => render(<Table label="Orders" columns={COLUMNS} rows={rows} getRowId={(row) => row.id} features={features} />);
const names = () => screen.getAllByRole("row").slice(1).map((row) => within(row).getAllByRole("cell").find((cell) => /[a-z]/i.test(cell.textContent!))?.textContent);

test("catalog and code agree on the features", () => {
  expect(Object.keys(items.elements.table.features)).toEqual(Object.keys(ALL));
  for (const [id, feature] of Object.entries(ALL)) expect(feature.id).toBe(id);
});

test("without features it is only a table", () => {
  show([]);
  expect(names()).toHaveLength(15);
  expect(screen.queryByRole("button")).toBeNull();
});

test("sort: numbers by value, text without case or accent, missing always last", () => {
  show([sort]);
  const head = (name: string) => screen.getByRole("columnheader", { name });
  const click = (name: string) => fireEvent.click(within(head(name)).getByRole("button"));
  click("Amount");
  const first = head("Amount").getAttribute("aria-sort");
  expect(names()[0]).toBe(first === "ascending" ? "Zoë" : "Bruno");
  expect(names().at(-1)).toBe("acme");
  click("Amount");
  expect(head("Amount").getAttribute("aria-sort")).not.toBe(first);
  expect(names().at(-1)).toBe("acme");
  click("Customer");
  if (head("Customer").getAttribute("aria-sort") === "descending") click("Customer");
  expect(names().slice(0, 4)).toEqual(["acme", "Bruno", "Client 1", "Client 2"]);
});

test("filter: ignores accents, and finds a column whose first value is missing", () => {
  show([filter], [ROWS[1], ...ROWS.filter((row) => row.id !== "b")]);
  const box = screen.getByRole("searchbox");
  fireEvent.change(box, { target: { value: "zoe" } });
  expect(names()).toEqual(["Zoë"]);
  fireEvent.change(box, { target: { value: "100" } });
  expect(names()).toEqual(["Bruno"]);
  fireEvent.change(box, { target: { value: "nothing" } });
  expect(screen.getByText("No results for these filters")).toBeTruthy();
});

test("paginate + filter: a search from page 2 shows its results", async () => {
  show([filter, paginate]);
  expect(names()).toHaveLength(10);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(names()).toHaveLength(5);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "bruno" } });
  await screen.findByText("Bruno");
  expect(names()).toEqual(["Bruno"]);
});

test("paginate: a new order keeps the page, a new sort or fewer rows go back to the first", async () => {
  const features = [sort, paginate];
  const { rerender } = show(features);
  const next = () => fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  next();
  rerender(<Table label="Orders" columns={COLUMNS} rows={[...ROWS].reverse()} getRowId={(row) => row.id} features={features} />);
  expect(screen.getByText("Page 2 of 2")).toBeTruthy();
  fireEvent.click(within(screen.getByRole("columnheader", { name: "Amount" })).getByRole("button"));
  expect(await screen.findByText("Page 1 of 2")).toBeTruthy();
  next();
  rerender(<Table label="Orders" columns={COLUMNS} rows={ROWS.slice(0, 3)} getRowId={(row) => row.id} features={features} />);
  expect(await screen.findByText("Page 1 of 1")).toBeTruthy();
});

test("select: all rows on all pages, and rows that left are not counted", () => {
  const { rerender } = show([select, paginate]);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));
  expect(screen.getByRole("status").textContent).toBe("15 selected");
  rerender(<Table label="Orders" columns={COLUMNS} rows={ROWS.slice(0, 3)} getRowId={(row) => row.id} features={[select, paginate]} />);
  expect(screen.getByRole("status").textContent).toBe("3 selected");
});

test("export: same search and order as the screen, all pages", async () => {
  let blob: Blob | undefined;
  URL.createObjectURL = (value) => { blob = value as Blob; return "blob:x"; };
  URL.revokeObjectURL = () => {};
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  show([filter, paginate, exportCsv]);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "client" } });
  fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
  expect(click).toHaveBeenCalled();
  const text = await new Promise<string>((done) => { const reader = new FileReader(); reader.onload = () => done(reader.result as string); reader.readAsText(blob!); });
  expect(text.trim().split("\r\n")).toHaveLength(13);
});

test("virtualize: draws only part of a long list", async () => {
  const height = vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(500);
  const width = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
  show([virtualize], Array.from({ length: 5000 }, (_, i) => ({ id: String(i), customer: `Client ${i}`, amount: i })));
  const drawn = (await screen.findAllByText(/^Client \d+$/)).length;
  expect(drawn).toBeGreaterThan(5);
  expect(drawn).toBeLessThan(60);
  expect(screen.getByRole("table").getAttribute("aria-rowcount")).toBe("5001");
  height.mockRestore();
  width.mockRestore();
});

test("every valid pair of features renders", () => {
  const conflicts = (id: string) => Object.keys((items.elements.table.features as Record<string, { conflicts?: object }>)[id].conflicts ?? {});
  for (const a of Object.keys(ALL)) for (const b of Object.keys(ALL)) {
    if (a === b || conflicts(a).includes(b)) continue;
    const { unmount } = show([ALL[a], ALL[b]]);
    expect(screen.getByRole("table"), `${a} + ${b}`).toBeTruthy();
    unmount();
  }
});

test("csv for spreadsheets: separator by locale, quotes, and no formulas", () => {
  expect(toCsv(["a", "b"], [["x,y", 1.5], ['say "hi"', -2]], "en-US")).toBe('a,b\r\n"x,y",1.5\r\n"say ""hi""",-2');
  expect(toCsv(["a"], [[1.5]], "pt-BR")).toBe("a\r\n1,5");
  expect(toCsv(["a", "b"], [["x", 1.5]], "pt-BR")).toBe("a;b\r\nx;1,5");
  expect(toCsv(["a"], [["=1+1"], ["+55 11 99999-0000"], ["-cmd|x"]], "en-US").split("\r\n").slice(1)).toEqual(["'=1+1", "+55 11 99999-0000", "'-cmd|x"]);
});

test("data: reads, counts what it could not read, and measures", () => {
  const fields = { date: "date", amount: "number", region: "text" } as const;
  const { rows, invalid } = parseCsv("date,amount,region\n2026-01-31,10,North\n2026-03-01,20,South\n2026-02-30,x,North\n,,\n", fields);
  expect(invalid).toBe(2);
  expect(rows).toHaveLength(3);
  expect(() => parseCsv("date,amount\n", fields)).toThrow("region");
  expect(byMonth(rows, "date", { sum: "amount" })).toEqual([{ month: "2026-01", value: 10 }, { month: "2026-02", value: 0 }, { month: "2026-03", value: 20 }]);
  expect(byGroup(rows, "region", { count: true })[0]).toEqual({ label: "North", value: 2 });
  expect(measure(rows, { average: "amount" })).toBe(15);
  expect(measure([], { sum: "amount" })).toBeNull();
  expect(measure([], { count: true })).toBe(0);
});

test("reordering part of the list keeps the other rows in place", () => {
  const all = ["1", "2", "3", "4"].map((rowId) => ({ rowId }));
  expect(mergeOrder(all, [all[3], all[1]]).map((row) => row.rowId)).toEqual(["1", "4", "3", "2"]);
});

test("filters: both ends of the period count, and it compares with the same length before", () => {
  const rows = ["2026-01-01", "2026-01-31", "2026-02-01"].map((date) => ({ date, region: "North" }));
  expect(filterRows(rows, { period: { from: "2026-01-01", to: "2026-01-31" }, choices: { region: "North" } }, "date")).toHaveLength(2);
  expect(previousPeriod({ from: "2026-03-01", to: "2026-03-30" })).toEqual({ from: "2026-01-30", to: "2026-02-28" });
});

test("filter bar: presets count from the newest day of the data", () => {
  const changed = vi.fn();
  function Screen() {
    const [value, setValue] = useState<FilterValues>({ period: {}, choices: {} });
    return <FilterBar value={value} today="2026-12-27" onValueChange={(next) => { changed(next); setValue(next); }} />;
  }
  render(<Screen />);
  fireEvent.click(screen.getByRole("button", { name: "Period: All time" }));
  fireEvent.click(screen.getByRole("button", { name: "Last 30 days" }));
  expect(changed).toHaveBeenCalledWith({ period: { from: "2026-11-28", to: "2026-12-27" }, choices: {} });
  expect(screen.getByRole("button", { name: "Period: Last 30 days" })).toBeTruthy();
});

test("metric: formats by locale and never divides by zero", () => {
  const { rerender } = render(<LocaleProvider locale="pt-BR" currency="BRL"><dl><Metric label="Receita" value={1500} previous={1000} format="currency" /></dl></LocaleProvider>);
  expect(screen.getByText(/R\$\s1\.500,00/)).toBeTruthy();
  expect(document.body.textContent).toContain("+50%");
  rerender(<dl><Metric label="Revenue" value={5} previous={0} /><Metric label="Average" value={null} previous={3} /></dl>);
  expect(document.body.textContent).not.toMatch(/Infinity|NaN|%/);
});

test("cn keeps the size and the color of a text", () => expect(cn("text-sm", "text-muted-foreground")).toBe("text-sm text-muted-foreground"));
