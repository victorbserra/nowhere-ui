import type { Meta } from "@storybook/react-vite";
import { useState } from "react";
import { Button as ButtonPart } from "@/ui/button/button";
import { Calendar as CalendarPart } from "@/ui/calendar/calendar";
import { Checkbox as CheckboxPart } from "@/ui/checkbox/checkbox";
import { DatePicker } from "@/ui/date/date";
import { Field as FieldPart } from "@/ui/field/field";
import { FileUpload as FileUploadPart } from "@/ui/file-upload/file-upload";
import { choice } from "@/ui/form/choice";
import { date } from "@/ui/form/date";
import { Form as FormPart, type FormField } from "@/ui/form/form";
import { long } from "@/ui/form/long";
import { toggle } from "@/ui/form/toggle";
import { Input as InputPart } from "@/ui/input/input";
import { Pagination as PaginationPart } from "@/ui/pagination/pagination";
import { PeriodPicker, type Period as Range } from "@/ui/period/period";
import { Prompt as PromptPart } from "@/ui/prompt/prompt";
import { Select as SelectPart } from "@/ui/select/select";
import { Switch as SwitchPart } from "@/ui/switch/switch";
import { Textarea as TextareaPart } from "@/ui/textarea/textarea";

export default { title: "Elements/Controls" } satisfies Meta;

const PLANS = ["Basic", "Plus", "A plan with a very long name that does not fit"].map((value) => ({ value, label: value }));
const FIELDS: FormField[] = [
  { id: "name", label: "Name", required: true },
  { id: "email", label: "Email", input: "email", help: "Only for invoices" },
  { id: "plan", label: "Plan", options: ["Basic", "Plus"], control: choice },
  { id: "since", label: "Since", type: "date", control: date },
  { id: "notes", label: "Notes", control: long },
  { id: "news", label: "Send news", type: "boolean", control: toggle },
];

export const Button = () => (
  <div className="flex flex-wrap items-center gap-3">
    <ButtonPart tone="primary">Save</ButtonPart><ButtonPart>Cancel</ButtonPart><ButtonPart tone="quiet">Skip</ButtonPart><ButtonPart tone="danger">Delete</ButtonPart>
    <ButtonPart size="sm">Small</ButtonPart><ButtonPart loading>Saving</ButtonPart><ButtonPart disabled>Disabled</ButtonPart>
  </div>
);
export const Calendar = () => <CalendarPart mode="single" defaultMonth={new globalThis.Date(2026, 0)} />;
export const Checkbox = () => <div className="flex gap-4"><CheckboxPart aria-label="Off" /><CheckboxPart aria-label="On" defaultChecked /><CheckboxPart aria-label="Some" checked="indeterminate" /></div>;
export const Date = () => { const [value, setValue] = useState("2026-01-31"); return <FieldPart label="Due on">{(control) => <DatePicker {...control} value={value} onValueChange={setValue} />}</FieldPart>; };
export const Field = () => (
  <div className="grid max-w-sm gap-4">
    <FieldPart label="Name" help="As in the contract">{(control) => <InputPart {...control} />}</FieldPart>
    <FieldPart label="Email" error="This is not an email">{(control) => <InputPart {...control} defaultValue="ana@" />}</FieldPart>
  </div>
);
export const FileUpload = () => { const [name, setName] = useState(""); return <><FileUploadPart label="Customers file" accept={[".csv"]} maxMegabytes={5} onFile={(file) => setName(file.name)} /><p className="mt-2 text-sm">{name}</p></>; };
export const Form = () => <div className="max-w-md"><FormPart fields={FIELDS} onSubmit={() => {}} submitLabel="Save" doneLabel="Saved" /></div>;
export const Input = () => <div className="grid max-w-sm gap-3"><InputPart aria-label="Name" placeholder="Name" /><InputPart aria-label="Price" prefix="$" defaultValue="120" /><InputPart aria-label="Locked" disabled defaultValue="Locked" /></div>;
export const Pagination = () => { const [page, setPage] = useState(3); return <PaginationPart page={page} pages={12} onPageChange={setPage} />; };
export const Period = () => { const [value, setValue] = useState<Range>({}); return <PeriodPicker value={value} onValueChange={setValue} today="2026-06-30" />; };
export const Prompt = () => <div className="grid gap-6"><PromptPart onSend={() => {}} onStop={() => {}} running={false} /><PromptPart onSend={() => {}} onStop={() => {}} running /></div>;
export const Select = () => { const [value, setValue] = useState("Basic"); return <FieldPart label="Plan" className="max-w-xs">{(control) => <SelectPart {...control} options={PLANS} value={value} onValueChange={setValue} />}</FieldPart>; };
export const Switch = () => <div className="flex gap-4"><SwitchPart aria-label="Off" /><SwitchPart aria-label="On" defaultChecked /></div>;
export const Textarea = () => <TextareaPart aria-label="Notes" rows={4} placeholder="Notes" />;
