import type { Meta } from "@storybook/react-vite";
import { ArchiveIcon, CopyIcon, MagnifyingGlassIcon, MapPinIcon, ShareNetworkIcon, TrashIcon, TruckIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { mask } from "@/lib/mask";
import { AmountInput as AmountInputPart } from "@/ui/amount-input/amount-input";
import { Button } from "@/ui/button/button";
import { Card } from "@/ui/card/card";
import { Checkbox } from "@/ui/checkbox/checkbox";
import { Combobox } from "@/ui/combobox/combobox";
import { Counter } from "@/ui/counter/counter";
import { DateField as DateFieldPart } from "@/ui/date-field/date-field";
import { Dialog } from "@/ui/dialog/dialog";
import { Field } from "@/ui/field/field";
import { Input } from "@/ui/input/input";
import { Menu } from "@/ui/menu/menu";
import { NavMenu as NavMenuPart } from "@/ui/nav-menu/nav-menu";
import { Select } from "@/ui/select/select";
import { Sheet } from "@/ui/sheet/sheet";
import { Sortable as SortablePart } from "@/ui/sortable/sortable";
import { Stepper } from "@/ui/stepper/stepper";
import { Switch } from "@/ui/switch/switch";
import { columns } from "@/ui/table/columns";
import { expand } from "@/ui/table/expand";
import { exportCsv } from "@/ui/table/export";
import { filter } from "@/ui/table/filter";
import { group } from "@/ui/table/group";
import { pin } from "@/ui/table/pin";
import { resize } from "@/ui/table/resize";
import { sort } from "@/ui/table/sort";
import { stack } from "@/ui/table/stack";
import { summary } from "@/ui/table/summary";
import { Table, type TableColumn } from "@/ui/table/table";
import { Textarea } from "@/ui/textarea/textarea";
import { TimeInput as TimeInputPart } from "@/ui/time-input/time-input";
import { Tooltip } from "@/ui/tooltip/tooltip";

export default { title: "Elements/Deeper" } satisfies Meta;

const CITIES = [
  { value: "sp", label: "São Paulo", description: "Delivery in 1 day", group: "Brazil", icon: <MapPinIcon aria-hidden /> },
  { value: "rj", label: "Rio de Janeiro", description: "Delivery in 2 days", group: "Brazil", icon: <MapPinIcon aria-hidden /> },
  { value: "rm", label: "Rome", group: "Italy", icon: <MapPinIcon aria-hidden /> },
  { value: "mi", label: "Milan", description: "Closed until March", group: "Italy", disabled: true, icon: <MapPinIcon aria-hidden /> },
];
const phone = mask("(##) ####-####", "(##) #####-####");
const wait = () => new Promise((done) => setTimeout(done, 1500));

export const Fields = () => {
  const [value, set] = useState({ phone: "", city: "", cities: ["sp", "rm"], notes: "", search: "oak chair", user: "ana" });
  const put = (more: Partial<typeof value>) => set({ ...value, ...more });
  return (
    <div className="grid max-w-3xl gap-5 sm:grid-cols-2">
      <Field label="Phone" optional help="With the area code">{(control) => <Input {...control} inputMode="tel" format={phone} value={value.phone} onChange={(event) => put({ phone: event.target.value })} />}</Field>
      <Field label="User name" success="It is free">{(control) => <Input {...control} prefix="@" counter maxLength={20} value={value.user} onChange={(event) => put({ user: event.target.value })} />}</Field>
      <Field label="Search">{(control) => <Input {...control} icon={<MagnifyingGlassIcon />} loading value={value.search} onChange={(event) => put({ search: event.target.value })} onClear={() => put({ search: "" })} />}</Field>
      <Field label="Address" aside={<a href="#help" className="underline underline-offset-4">Where is it?</a>}>{(control) => <Input {...control} look="underline" placeholder="Underlined" />}</Field>
      <Field label="City">{(control) => <Select {...control} placeholder="Pick a city" options={CITIES} value={value.city} onValueChange={(city) => put({ city })} />}</Field>
      <Field label="Cities">{(control) => <Combobox {...control} multiple max={3} clearable options={CITIES} value={value.cities} onValueChange={(cities) => put({ cities })} />}</Field>
      <Field label="Notes" className="sm:col-span-2">{(control) => <Textarea {...control} rows={2} maxRows={6} counter maxLength={300} placeholder="Grows with the text" value={value.notes} onChange={(event) => put({ notes: event.target.value })} />}</Field>
      <Checkbox label="Gift" description="We add a card, without the price." defaultChecked />
      <Switch label="Order updates" description="By email, when something changes." defaultChecked />
    </div>
  );
};
export const AmountInput = () => { const [value, set] = useState<number | null>(1250); return <div className="max-w-56"><AmountInputPart label="Price" format="currency" value={value} onValueChange={set} min={0} /></div>; };
export const DateField = () => { const [day, setDay] = useState("1990-02-14"); const [time, setTime] = useState(""); return <div className="flex gap-3"><DateFieldPart label="Birthday" value={day} onValueChange={setDay} /><DateFieldPart label="Time" kind="time" value={time} onValueChange={setTime} /></div>; };
export const TimeInput = () => { const [value, set] = useState("09:30"); return <TimeInputPart aria-label="Time" value={value} onValueChange={set} min="09:00" max="12:00" taken={["10:00", "10:30"]} />; };
export const Sortable = () => { const [items, set] = useState(["Cut the wood", "Glue the legs", "Paint"]); return <div className="max-w-sm"><SortablePart label="Steps" items={items} getId={(item) => item} getName={(item) => item} onItemsChange={set} render={(item) => <span className="text-sm">{item}</span>} /></div>; };
export const NavMenu = () => <div className="min-h-72"><NavMenuPart label="Main" current="#about" items={[{ title: "Products", items: [{ title: "Chairs", href: "#chairs", description: "Oak and beech, made to order", icon: <TruckIcon aria-hidden /> }, { title: "Tables", href: "#tables", description: "From two to twelve seats", icon: <ArchiveIcon aria-hidden /> }] }, { title: "About", href: "#about" }]} /></div>;

export const Actions = () => {
  const [grid, setGrid] = useState(true);
  const items = [
    { title: "Copy", icon: <CopyIcon aria-hidden />, shortcut: "Ctrl C", run: () => {} },
    { title: "Share", icon: <ShareNetworkIcon aria-hidden />, items: [{ title: "By email", href: "#mail" }, { title: "Copy the link", run: () => {} }] },
    { title: "Show the grid", checked: grid, run: () => setGrid(!grid), line: true },
    { title: "Delete", icon: <TrashIcon aria-hidden />, danger: true, line: true, description: "You can undo it", run: () => {} },
  ];
  return (
    <div className="flex flex-col items-start gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button tone="primary" loadingText="Saving" onClick={wait}>Save, and wait</Button>
        <Button tone="link">A quiet link</Button>
        <Menu trigger={<Button>More</Button>} items={items} header={<><p className="font-medium">Ana Lima</p><p className="text-xs text-muted-foreground">ana@example.com</p></>} />
        <Tooltip text="Save" shortcut="Ctrl S" arrow side="bottom"><Button>Point at me</Button></Tooltip>
        <Dialog trigger={<Button>Open a dialog</Button>} title="Send the order?" description="The customer gets an email." icon={<TruckIcon />} closable actions={<Button tone="primary">Send</Button>} />
        <Sheet trigger={<Button>Open from below</Button>} title="Filters" description="Drag it down to close."><p className="pb-10 text-sm text-muted-foreground">Any content goes here.</p></Sheet>
      </div>
      <Menu on="right-click" items={items} trigger={<div className="grid h-24 w-full max-w-sm place-items-center rounded-lg border border-dashed border-input text-sm text-muted-foreground">Right click here</div>} />
      <Stepper direction="down" current={2} onStepChange={() => {}} steps={[{ title: "Order", description: "3 products" }, { title: "Address", problem: true, description: "The number is missing" }, { title: "Payment" }, { title: "Gift card", optional: true }]} />
    </div>
  );
};
export const Cards = () => (
  <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
    <Card title="Recommended" description="The one most people pick" selected><p className="text-3xl font-semibold"><Counter value={12500} format="number" /></p></Card>
    <Card title="Loading" loading />
    <Card title="Opens and closes" description="A click on the title" collapsible><p className="text-sm">It works without scripts too.</p></Card>
    <Card title="Picture at the side" mediaAt="side" media={<div className="min-h-32 bg-primary/20" />}><p className="text-sm text-muted-foreground">When there is room.</p></Card>
  </div>
);

type Sale = { id: string; customer: string; city: string; amount: number; margin: number; date: string; seller: string; late: boolean };
const SALES: Sale[] = Array.from({ length: 9 }, (_, index) => ({ id: String(index), customer: ["Zoë Alves", "Bruno Reis", "Carla Dias"][index % 3] + ` ${index + 1}`, city: ["Rome", "Paris", "São Paulo"][index % 3], amount: 120 + index * 87, margin: 0.1 + index / 50, date: `2026-0${index + 1}-12`, seller: index % 2 ? "Rui" : "Ana", late: index === 2 }));
const COLUMNS: TableColumn<Sale>[] = [{ id: "customer", label: "Customer" }, { id: "city", label: "City" }, { id: "date", label: "Date", format: "date" }, { id: "margin", label: "Margin", format: "percent", hidden: true }, { id: "amount", label: "Amount", format: "currency" }];
const WORK = [sort, filter, group, columns, exportCsv, expand, summary, stack];
const WIDE = [sort, resize, pin];
export const TableForWork = () => <Table label="Sales" columns={COLUMNS} rows={SALES} getRowId={(row) => row.id} features={WORK} toneOf={(row) => (row.late ? "warning" : undefined)} />;
export const TableWithWidths = () => <Table label="Sales" columns={COLUMNS} rows={SALES} getRowId={(row) => row.id} features={WIDE} striped maxHeight="16rem" />;
