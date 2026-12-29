// @vitest-environment jsdom
import "./setup";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";
// @ts-expect-error internal, without types
import { controlOf } from "../composer/code.mjs";
import { LocaleProvider } from "@/lib/locale";
import { mask } from "@/lib/mask";
import { AmountInput } from "@/ui/amount-input/amount-input";
import { Button } from "@/ui/button/button";
import { Card } from "@/ui/card/card";
import { Checkbox } from "@/ui/checkbox/checkbox";
import { Combobox, type ComboboxOption } from "@/ui/combobox/combobox";
import { Counter } from "@/ui/counter/counter";
import { DateField } from "@/ui/date-field/date-field";
import { Dialog } from "@/ui/dialog/dialog";
import { Input } from "@/ui/input/input";
import { Menu } from "@/ui/menu/menu";
import { Select } from "@/ui/select/select";
import { NavMenu } from "@/ui/nav-menu/nav-menu";
import { Sheet } from "@/ui/sheet/sheet";
import { Sortable } from "@/ui/sortable/sortable";
import { Stepper } from "@/ui/stepper/stepper";
import { Switch } from "@/ui/switch/switch";
import { columns } from "@/ui/table/columns";
import { expand } from "@/ui/table/expand";
import { filter } from "@/ui/table/filter";
import { group } from "@/ui/table/group";
import { resize } from "@/ui/table/resize";
import { summary } from "@/ui/table/summary";
import { Table, type TableColumn, type TableFeature } from "@/ui/table/table";
import { Textarea } from "@/ui/textarea/textarea";
import { TimeInput } from "@/ui/time-input/time-input";

Element.prototype.scrollIntoView = () => {};
Element.prototype.hasPointerCapture = () => false;
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

test("mask: shapes, ignores what does not fit, and picks the pattern by length", () => {
  const phone = mask("(##) ####-####", "(##) #####-####");
  expect(phone("1133334444")).toBe("(11) 3333-4444");
  expect(phone("11933334444")).toBe("(11) 93333-4444");
  expect(phone("(11) 9")).toBe("(11) 9");
  expect(phone("abc")).toBe("");
  expect(mask("@@@-#*##")("abc1d23")).toBe("abc-1d23");
  // Taking the last digit out must not leave the separator behind.
  expect(phone("(11")).toBe("(11");
});

test("input: stores the shaped text, counts it, and a field that is only read cannot be emptied", () => {
  const Demo = () => { const [value, set] = useState(""); return <Input aria-label="Code" format={mask("###-###")} counter maxLength={7} value={value} onChange={(event) => set(event.target.value)} />; };
  const { container } = render(<Demo />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "123456" } });
  expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("123-456");
  expect(container.textContent).toContain("7/7");
  render(<Input aria-label="Fixed" readOnly value="x" onClear={() => {}} />);
  expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  render(<Textarea aria-label="Notes" counter maxLength={10} value="abc" readOnly />);
  expect(document.body.textContent).toContain("3/10");
});

test("button: waits for the promise of the click, and is free again when it fails", async () => {
  let fail!: (reason: Error) => void;
  const lost = vi.fn();
  process.on("unhandledRejection", lost);
  const click = vi.fn(() => new Promise((_, no) => { fail = no; }));
  render(<Button loadingText="Saving" onClick={click}>Save</Button>);
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("button").textContent).toBe("Saving");
  fireEvent.click(screen.getByRole("button"));
  expect(click).toHaveBeenCalledTimes(1);
  await act(async () => { fail(new Error("offline")); });
  expect(screen.getByRole("button").textContent).toBe("Save");
  await waitFor(() => expect(lost).toHaveBeenCalled());
  process.off("unhandledRejection", lost);
});

test("select: placeholder, groups, and a choice that empties it", async () => {
  const change = vi.fn();
  const user = userEvent.setup();
  const { rerender } = render(<Select aria-label="City" placeholder="Pick a city" value="" onValueChange={change} options={[{ value: "sp", label: "São Paulo", group: "Brazil" }, { value: "rm", label: "Rome", group: "Italy", disabled: true }]} />);
  expect(screen.getByRole("combobox").textContent).toBe("Pick a city");
  screen.getByRole("combobox").focus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("group", { name: "Brazil" })).toBeTruthy();
  expect(screen.getByRole("option", { name: "Rome" }).getAttribute("aria-disabled")).toBe("true");
  await user.keyboard("{Enter}");
  expect(change).toHaveBeenCalledWith("sp");
  rerender(<Select aria-label="City" value="" emptyLabel="Any" onValueChange={change} options={[{ value: "sp", label: "São Paulo" }]} />);
  expect(screen.getByRole("combobox").textContent).toBe("Any");
});

const CITIES: ComboboxOption[] = [{ value: "sp", label: "São Paulo" }, { value: "rj", label: "Rio" }, { value: "rm", label: "Rome", disabled: true }];
test("combobox: several values, a limit, and names of the ones a server no longer sends", async () => {
  const user = userEvent.setup();
  const Demo = ({ options }: { options: ComboboxOption[] }) => { const [value, set] = useState<string[]>([]); return <><Combobox multiple max={2} aria-label="Cities" options={options} value={value} onValueChange={set} clearable /><output>{value.join("|")}</output></>; };
  const { rerender } = render(<Demo options={CITIES} />);
  await user.click(screen.getByRole("combobox", { name: "Cities" }));
  await user.click(screen.getByRole("option", { name: /São Paulo/ }));
  await user.click(screen.getByRole("option", { name: /Rio/ }));
  expect(document.querySelector("output")!.textContent).toBe("sp|rj");
  await user.keyboard("{Escape}");
  rerender(<Demo options={[]} />);
  await user.click(screen.getByRole("button", { name: "Remove São Paulo" }));
  expect(document.querySelector("output")!.textContent).toBe("rj");
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(document.querySelector("output")!.textContent).toBe("");
});

test("combobox: creates what was not found, and asks a server once the person stops typing", async () => {
  const user = userEvent.setup();
  const [create, change, ask] = [vi.fn(), vi.fn(), vi.fn()];
  const { rerender } = render(<Combobox aria-label="City" options={CITIES} value="" onValueChange={change} onCreate={create} />);
  await user.click(screen.getByRole("combobox"));
  await user.keyboard("sao paulo");
  expect(screen.queryByRole("option", { name: /Add/ })).toBeNull();
  await user.keyboard("x");
  await user.click(screen.getByRole("option", { name: "Add “sao paulox”" }));
  expect(create).toHaveBeenCalledWith("sao paulox");
  expect(change).toHaveBeenCalledWith("sao paulox");
  rerender(<Combobox aria-label="City" options={CITIES} value="" onValueChange={change} onSearch={ask} />);
  await user.click(screen.getByRole("combobox"));
  await waitFor(() => expect(ask).toHaveBeenCalledWith(""));
  await user.keyboard("zz");
  await waitFor(() => expect(ask).toHaveBeenLastCalledWith("zz"));
  expect(ask).toHaveBeenCalledTimes(2);
  expect(screen.getAllByRole("option")).toHaveLength(3);
});

test("menu: groups, an option that stays open, another level, and a right click", async () => {
  const user = userEvent.setup();
  const [toggle, copy] = [vi.fn(), vi.fn()];
  const items = [{ title: "Copy", run: copy, group: "Edit" }, { title: "Grid", checked: true, run: toggle }, { title: "Share", items: [{ title: "By email", href: "#mail" }] }];
  const { unmount } = render(<Menu trigger={<Button>More</Button>} items={items} />);
  await user.click(screen.getByRole("button", { name: "More" }));
  expect(screen.getByRole("group", { name: "Edit" })).toBeTruthy();
  await user.click(screen.getByRole("menuitemcheckbox", { name: "Grid" }));
  expect(toggle).toHaveBeenCalled();
  expect(screen.getByRole("menu")).toBeTruthy();
  await user.click(screen.getByRole("menuitem", { name: "Share" }));
  expect(await screen.findByRole("menuitem", { name: "By email" })).toBeTruthy();
  unmount();
  render(<Menu on="right-click" trigger={<div>Row</div>} items={items} />);
  fireEvent.contextMenu(screen.getByText("Row"));
  await user.click(await screen.findByRole("menuitem", { name: "Copy" }));
  expect(copy).toHaveBeenCalled();
});

test("dialog: a persistent one ignores Escape, and the others close", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const { rerender } = render(<Dialog open persistent onOpenChange={change} title="Unsaved" closable />);
  await user.keyboard("{Escape}");
  expect(change).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(change).toHaveBeenCalledWith(false);
  rerender(<Dialog open onOpenChange={change} title="Unsaved" />);
  await user.keyboard("{Escape}");
  expect(change).toHaveBeenCalledTimes(2);
});

test("labels belong to their control, steps that are done go back, and a card opens at the title", async () => {
  const [check, turn, go] = [vi.fn(), vi.fn(), vi.fn()];
  render(<><Checkbox label="Terms" description="Read them" onCheckedChange={check} /><Switch label="Alerts" onCheckedChange={turn} /><Stepper steps={["One", { title: "Two", problem: true }, "Three"]} current={2} onStepChange={go} /><Card title="More" collapsible closed>Inside</Card></>);
  fireEvent.click(screen.getByText("Terms"));
  fireEvent.click(screen.getByText("Alerts"));
  expect(check).toHaveBeenCalledWith(true);
  expect(turn).toHaveBeenCalledWith(true);
  expect(screen.getByRole("checkbox").getAttribute("aria-describedby")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Two/ }));
  expect(go).toHaveBeenCalledWith(1);
  expect(screen.queryByRole("button", { name: /Three/ })).toBeNull();
  expect(screen.getByText("More").closest("details")!.open).toBe(false);
});

test("time: the choices follow the limits, and the taken ones cannot be chosen", async () => {
  render(<TimeInput aria-label="Time" value="09:30" onValueChange={() => {}} min="09:00" max="10:15" taken={["10:00"]} />);
  screen.getByRole("combobox").focus();
  await userEvent.setup().keyboard("{Enter}");
  const options = screen.getAllByRole("option");
  expect(options.map((option) => option.textContent!.replace(/\s/g, " "))).toEqual(["9:00 AM", "9:30 AM", "10:00 AM"]);
  expect(options[2].getAttribute("aria-disabled")).toBe("true");
});

type Sale = { id: string; city: string; amount: number | null; rate: number; note: string };
const SALES: Sale[] = [{ id: "1", city: "Rome", amount: 10, rate: 0.1, note: "gift" }, { id: "2", city: "Paris", amount: null, rate: 0.3, note: "" }, { id: "3", city: "Rome", amount: 30, rate: 0.2, note: "late" }];
const COLUMNS: TableColumn<Sale>[] = [{ id: "city", label: "City" }, { id: "amount", label: "Amount", format: "number" }, { id: "rate", label: "Rate", format: "percent", hidden: true }];
const table = (features: TableFeature[]) => render(<Table label="Sales" columns={COLUMNS} rows={SALES} getRowId={(row) => row.id} features={features} />);

test("table columns: one starts hidden, comes back, and the last one stays", async () => {
  const user = userEvent.setup();
  table([columns, summary]);
  expect(screen.queryByRole("columnheader", { name: "Rate" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Columns" }));
  await user.click(screen.getByRole("checkbox", { name: "Rate" }));
  expect(screen.getByText("Rate", { selector: "th" })).toBeTruthy();
  await user.click(screen.getByRole("checkbox", { name: "Rate" }));
  await user.click(screen.getByRole("checkbox", { name: "Amount" }));
  expect((screen.getByRole("checkbox", { name: "City" }) as HTMLButtonElement).disabled).toBe(true);
});

test("table summary: adds what the search shows, and skips missing values", () => {
  table([filter, summary]);
  const last = () => screen.getAllByRole("row").at(-1)!.textContent;
  expect(last()).toContain("40");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "30" } });
  expect(last()).toContain("30");
});

test("table group and expand: rows with the same value together, closed at the heading, and each one opens", async () => {
  const user = userEvent.setup();
  table([group, expand]);
  screen.getByRole("combobox", { name: "Group" }).focus();
  await user.keyboard("{Enter}{ArrowDown}{Enter}");
  const rome = screen.getByRole("button", { name: "Rome 2" });
  expect(screen.getAllByRole("button", { name: "Details" })).toHaveLength(3);
  fireEvent.click(screen.getAllByRole("button", { name: "Details" })[0]);
  expect(screen.getByText("gift")).toBeTruthy();
  fireEvent.click(rome);
  expect(screen.getAllByRole("button", { name: "Details" })).toHaveLength(1);
});

test("table resize: the arrows change the width, and a double click gives it back", () => {
  table([resize]);
  const head = screen.getAllByRole("columnheader")[0];
  Object.defineProperty(head, "offsetWidth", { value: 200 });
  const handle = within(head).getByRole("button", { name: "Change the width of City" });
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(head.style.width).toBe("216px");
  fireEvent.doubleClick(handle);
  expect(head.style.width).toBe("");
});

test("forms: a long list of options is searched, unless the spec says", () => {
  const options = Array.from({ length: 13 }, (_, index) => `City ${index}`);
  expect(controlOf({ type: "text", options })).toBe("search");
  expect(controlOf({ type: "text", options, input: "radio" })).toBe("radio");
  expect(controlOf({ type: "text", options: options.slice(0, 12) })).toBe("choice");
});

test("amount: money is typed the way of the language, and empty is not zero", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const Demo = () => { const [value, set] = useState<number | null>(1234.5); return <LocaleProvider locale="pt-BR" currency="BRL"><AmountInput label="Preço" format="currency" value={value} onValueChange={(next) => { change(next); set(next); }} /></LocaleProvider>; };
  render(<Demo />);
  const input = screen.getByLabelText<HTMLInputElement>("Preço");
  expect(input.value.replace(/\s/g, " ")).toBe("R$ 1.234,50");
  await user.clear(input);
  expect(change).toHaveBeenLastCalledWith(null);
  await user.type(input, "2.500,75");
  await user.tab();
  expect(change).toHaveBeenLastCalledWith(2500.75);
});

test("date field: the order follows the language, and the value is always the same", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const Demo = () => { const [value, set] = useState("1990-02-01"); return <LocaleProvider locale="pt-BR"><DateField label="Nascimento" value={value} onValueChange={(next) => { change(next); set(next); }} /></LocaleProvider>; };
  render(<Demo />);
  const parts = screen.getAllByRole("spinbutton");
  expect(parts.map((part) => part.getAttribute("aria-valuenow"))).toEqual(["1", "2", "1990"]);
  await user.click(parts[0]);
  await user.keyboard("25");
  expect(change).toHaveBeenLastCalledWith("1990-02-25");
});

test("sheet, menu of the site, counter and list: open, name themselves, and show the real number", async () => {
  const user = userEvent.setup();
  render(<Sheet trigger={<Button>Filters</Button>} title="Pick">Inside</Sheet>);
  await user.click(screen.getByRole("button", { name: "Filters" }));
  expect(await screen.findByRole("dialog", { name: "Pick" })).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  render(<NavMenu label="Main" current="/about" items={[{ title: "Products", items: [{ title: "Chairs", href: "/chairs", description: "To sit" }] }, { title: "About", href: "/about" }]} />);
  expect(screen.getByRole("link", { name: "About" }).getAttribute("aria-current")).toBe("page");
  await user.click(screen.getByRole("button", { name: "Products" }));
  expect((await screen.findByRole("link", { name: /Chairs/ })).getAttribute("href")).toBe("/chairs");
  render(<Counter value={12500} suffix=" orders" />);
  expect(document.querySelector(".sr-only")).toBeTruthy();
  expect(screen.getAllByText("12,500").length).toBeGreaterThan(0);
  render(<Sortable label="Order" items={["a", "b"]} getId={(id) => id} getName={(id) => id} onItemsChange={() => {}} render={(id) => id} />);
  expect(screen.getByRole("button", { name: "Move a" })).toBeTruthy();
});
