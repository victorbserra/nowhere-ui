// @vitest-environment jsdom
import "./setup";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { ImportData } from "@/blocks/import-data";
import { StepForm } from "@/blocks/step-form";
import { toCsv } from "@/lib/csv";
import type { DataRow } from "@/lib/data";
import { checkRows, decodeText, localFormat, matchColumns, readTable, type ImportField } from "@/lib/import";

const FIELDS: ImportField[] = [
  { id: "name", label: "Name", required: true }, { id: "email", label: "E-mail", input: "email" }, { id: "since", label: "Since", type: "date" },
  { id: "credit", label: "Credit limit", type: "number" }, { id: "status", label: "Status", options: ["Lead", "Active"] },
];
const EXISTING: DataRow[] = [{ rowId: "1", name: "Acme", email: "a@acme.example", since: null, credit: 5, status: "Lead" }];
const check = (csv: string, format = localFormat("en-US"), match?: string) => {
  const table = readTable(csv)!;
  return checkRows(table, FIELDS, matchColumns(FIELDS, table.header), format, EXISTING, match);
};
beforeEach(() => { vi.restoreAllMocks(); });

test("reads the encodings and separators that spreadsheets write", () => {
  expect(decodeText(new Uint8Array([0x4a, 0x6f, 0xe3, 0x6f]))).toBe("João");
  expect(decodeText(new TextEncoder().encode("João"))).toBe("João");
  expect(decodeText(new Uint8Array([0xff, 0xfe, 0x4a, 0, 0xe3, 0]))).toBe("Jã");
  expect(readTable("\uFEFFa;b\n1;2\n\n3;4")).toEqual({ header: ["a", "b"], rows: [{ line: 2, cells: ["1", "2"] }, { line: 4, cells: ["3", "4"] }] });
  expect(readTable("a,b\n")).toBeNull();
  expect(readTable("")).toBeNull();
  expect(readTable('a,b\n"open,2')).toBeNull();
});

test("matches columns by label or id, whatever the case, accents and symbols", () => {
  expect(matchColumns(FIELDS, ["CREDIT_LIMIT", "email", "", "Náme"])).toEqual({ name: 3, email: 1, since: -1, credit: 0, status: -1 });
});

test("numbers and dates follow the chosen format, and never guess", () => {
  const values = (cell: string, field: string, locale: string) => { const { changes, problems } = check(`name;${field}\nX;${cell}`, localFormat(locale)); return changes[0]?.values[field] ?? problems[0].reason; };
  expect(values("R$ 1.234,56", "credit", "pt-BR")).toBe(1234.56);
  expect(values("$1,234.56", "credit", "en-US")).toBe(1234.56);
  expect(values("1.234,56", "credit", "en-US")).toBe("invalidNumber");
  expect(values("1234.56", "credit", "pt-BR")).toBe("invalidNumber");
  expect(values("-10", "credit", "pt-BR")).toBe(-10);
  expect(values("31/12/2026", "since", "pt-BR")).toBe("2026-12-31");
  expect(values("31/12/2026", "since", "en-US")).toBe("invalidDate");
  expect(values("2/3/2026", "since", "en-US")).toBe("2026-02-03");
  expect(values("30/02/2026", "since", "pt-BR")).toBe("invalidDate");
  expect(values("2026-12-31", "since", "pt-BR")).toBe("2026-12-31");
});

test("a row with a problem stays out, with its number and reason", () => {
  const { changes, problems, skipped } = check("name,email,status\nBirch,b@birch.example,active\n,c@c.example,Lead\nDelta,not an email,Other");
  expect(changes).toEqual([{ values: { name: "Birch", email: "b@birch.example", status: "Active" } }]);
  expect(problems.map(({ line, reason }) => [line, reason])).toEqual([[3, "required"], [4, "invalidEmail"], [4, "invalidOption"]]);
  expect(skipped).toBe(2);
});

test("with match: changes what exists, keeps what is blank, and refuses a repeated row", () => {
  const { changes, problems, updated } = check("name,email,credit\n,A@ACME.example,9\nNew,n@n.example,\nAgain,n@n.example,1", undefined, "email");
  expect(changes).toEqual([{ rowId: "1", values: { email: "A@ACME.example", credit: 9 } }, { values: { name: "New", email: "n@n.example", credit: null } }]);
  expect(updated).toBe(1);
  expect(problems.map(({ reason }) => reason)).toEqual(["repeatedRow"]);
});

test.each(["en-US", "pt-BR"])("reads back what our own export writes, in %s", (locale) => {
  const row = { name: "=SUM(1)", email: "x@x.example", since: "2026-01-31", credit: 1234.5, status: "Lead" };
  expect(check(toCsv(FIELDS.map(({ label }) => label), [Object.values(row)], locale), localFormat(locale)).changes[0].values).toEqual(row);
});

const choose = (content: string, name = "people.csv") => fireEvent.change(screen.getByLabelText(/Choose a CSV/), { target: { files: [new File([content], name)] } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

test("import: from the file to the saved records", async () => {
  const save = vi.fn(async () => {});
  render(<ImportData fields={FIELDS} rows={EXISTING} match="email" onImport={save} listHref="#/people" />);
  choose("x", "people.xlsx");
  expect(screen.getByText(/Choose a file of this type/)).toBeTruthy();
  choose("only a header");
  expect(await screen.findByText(/no table with a header/)).toBeTruthy();
  choose("Company,email\nAcme 2,a@acme.example\nBirch,b@birch.example\nBad,nope");
  expect(await screen.findByText("Choose a column for: Name")).toBeTruthy();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Continue" }).disabled).toBe(true);
  click("Back");
  choose("Name,email,Credit limit\nAcme 2,a@acme.example,\nBirch,b@birch.example,7\nBad,nope,");
  await screen.findByText(/people.csv: 3 rows/);
  click("Continue");
  // The blank cell keeps the 5 that was there.
  expect(screen.getByRole("row", { name: /Acme 2/ }).textContent).toContain("5");
  expect(screen.getByText("New: 1. Updated: 1. Left out: 1.")).toBeTruthy();
  expect(document.activeElement?.textContent).toBe("Check");
  expect(save).not.toHaveBeenCalled();
  click("Import 2 records");
  expect(await screen.findByText("The file was imported")).toBeTruthy();
  expect(save).toHaveBeenCalledWith([{ rowId: "1", values: { name: "Acme 2", email: "a@acme.example" } }, { values: { name: "Birch", email: "b@birch.example", credit: 7 } }]);
});

test("import: a failure keeps the check open", async () => {
  render(<ImportData fields={FIELDS} rows={[]} onImport={async () => { throw new Error("Quota exceeded"); }} />);
  choose("Name\nAcme");
  await screen.findByText(/people.csv/);
  click("Continue");
  click("Import 1 records");
  expect(await screen.findByText("Quota exceeded")).toBeTruthy();
});

test("steps: check each one, keep what was typed when going back, and save only after the review", async () => {
  const save = vi.fn(async () => {});
  const dirty = vi.fn();
  const steps = [{ title: "Contact", fields: [{ id: "name", label: "Name", required: true }] }, { title: "Terms", fields: [{ id: "credit", label: "Credit", type: "number" as const }] }];
  render(<StepForm steps={steps} onSave={save} onDirtyChange={dirty} />);
  click("Continue");
  expect(screen.getByText("Fill in this field")).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Name/), { target: { value: "Acme" } });
  click("Continue");
  await screen.findByRole("heading", { name: "Terms" });
  fireEvent.change(screen.getByLabelText(/Credit/), { target: { value: "1500" } });
  click("Back");
  expect(screen.getByLabelText<HTMLInputElement>(/Name/).value).toBe("Acme");
  click("Continue");
  await screen.findByRole("heading", { name: "Terms" });
  expect(screen.getByLabelText<HTMLInputElement>(/Credit/).value).toBe("1500");
  click("Continue");
  await screen.findByRole("heading", { name: "Review" });
  expect(screen.getByText("1,500")).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  expect(dirty).toHaveBeenLastCalledWith(true);
  click("Save");
  await waitFor(() => expect(save).toHaveBeenCalledWith({ name: "Acme", credit: 1500 }));
  expect(await screen.findByText("The record was saved")).toBeTruthy();
  expect(dirty).toHaveBeenLastCalledWith(false);
});
