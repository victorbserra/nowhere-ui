// @vitest-environment jsdom
import "./setup";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { RecordForm } from "@/blocks/record-form";
import { SignIn } from "@/blocks/sign-in";
import { useUnsaved } from "@/blocks/unsaved";
import { useRecords } from "@/lib/records";
import { signIn } from "@/lib/session";
import { useSettings } from "@/lib/settings";
import { Form, type FormField } from "@/ui/form/form";
import { choice } from "@/ui/form/choice";
import { toggle } from "@/ui/form/toggle";

const FIELDS = { name: "text", credit: "number" } as const;
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", async () => new Response("name,credit\nAcme,10\nBirch,20\n", { headers: { "content-type": "text/csv" } }));
});
const open = async () => {
  const hook = renderHook(() => useRecords("app/people", "data/people.csv", FIELDS));
  await waitFor(() => expect(hook.result.current.state.status).toBe("ready"));
  return { ...hook, names: () => (hook.result.current.state as any).rows.map((row: any) => row.name) };
};
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("records: add, change, remove, and find them again", async () => {
  const { result, names, unmount } = await open();
  await act(async () => { await result.current.save({ name: "Cobalt" }); });
  await act(async () => { await result.current.save({ name: "Acme 2" }, "1"); });
  await act(() => result.current.remove("2"));
  expect(names()).toEqual(["Cobalt", "Acme 2"]);
  expect((result.current.state as any).rows).toMatchObject([{ credit: null }, { credit: 10 }]);
  unmount();
  expect((await open()).names()).toEqual(["Cobalt", "Acme 2"]);
});

test("records: two tabs do not lose the changes of each other", async () => {
  const [first, second] = [await open(), await open()];
  await act(async () => { await first.result.current.save({ name: "From tab 1" }); });
  await act(async () => { await second.result.current.save({ name: "From tab 2" }); });
  expect(second.names()).toEqual(["From tab 2", "From tab 1", "Acme", "Birch"]);
});

test("records: a full browser reports the failure, and unreadable content is ignored", async () => {
  localStorage.setItem("nowhere:app/people", '[{"name":"no id"}]');
  const { result, names } = await open();
  expect(names()).toEqual(["Acme", "Birch"]);
  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Quota exceeded"); });
  await expect(result.current.save({ name: "X" })).rejects.toThrow("Quota exceeded");
  expect(names()).toEqual(["Acme", "Birch"]);
  full.mockRestore();
});

test("records: a field added later is blank in what was already saved", async () => {
  localStorage.setItem("nowhere:app/people", '[{"rowId":"1","name":"Acme"}]');
  const { result } = await open();
  expect((result.current.state as any).rows).toEqual([{ rowId: "1", name: "Acme", credit: null }]);
});

test("settings: defaults until saved, and each group on its own", async () => {
  const defaults = { a: { on: true, size: 1 }, b: { on: false } };
  const { result } = renderHook(() => useSettings("app/settings", defaults));
  expect(result.current.value("a")).toEqual({ on: true, size: 1 });
  await act(() => result.current.save("a", { on: false, size: null }));
  expect(result.current.value("a")).toEqual({ on: false, size: null });
  expect(result.current.value("b")).toEqual({ on: false });
});

const FORM: FormField[] = [
  { id: "name", label: "Name", required: true }, { id: "email", label: "Email", input: "email" },
  { id: "credit", label: "Credit", type: "number" }, { id: "status", label: "Status", options: ["Lead"], control: choice }, { id: "on", label: "On", type: "boolean", control: toggle },
];

test("form: checks, moves the focus to the first problem, and sends typed values", async () => {
  const submit = vi.fn();
  render(<Form fields={FORM} onSubmit={submit} submitLabel="Save" doneLabel="Saved" />);
  type(/Email/, "not an email");
  click("Save");
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByText("Fill in this field")).toBeTruthy();
  expect(screen.getByText(/Enter an email like/)).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByLabelText(/Name/));
  type(/Name/, "  Acme ");
  type(/Email/, "");
  type(/Credit/, "1.50");
  fireEvent.click(screen.getByRole("switch"));
  click("Save");
  expect(await screen.findByText("Saved")).toBeTruthy();
  expect(submit).toHaveBeenCalledWith({ name: "Acme", email: null, credit: 1.5, status: null, on: true });
});

test("form: a failure keeps what was typed", async () => {
  render(<Form fields={FORM} onSubmit={async () => { throw new Error("Server is away"); }} submitLabel="Save" />);
  type(/Name/, "Acme");
  click("Save");
  expect(await screen.findByText("Server is away")).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>(/Name/).value).toBe("Acme");
});

test("record form: deletes only after the confirmation", async () => {
  const remove = vi.fn(async () => {});
  render(<RecordForm title="Customer" fields={FORM} record={{ name: "Acme" }} onSave={async () => {}} onRemove={remove} onClose={() => {}} />);
  click("Delete");
  expect(screen.getByRole("alertdialog")).toBeTruthy();
  click("Cancel");
  expect(remove).not.toHaveBeenCalled();
  click("Delete");
  click("Delete");
  await waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
});

test("unsaved: asks before going to another page of a site, and then lets the link work", () => {
  function Screen() {
    const { track, prompt } = useUnsaved();
    return <>{prompt}<a href="/other">Other</a><Form fields={FORM} onSubmit={() => {}} submitLabel="Save" onDirtyChange={track("a")} /></>;
  }
  const followed = vi.fn((event: Event) => { event.preventDefault(); });
  document.addEventListener("click", followed);
  render(<Screen />);
  type(/Name/, "Acme");
  fireEvent.click(screen.getByText("Other"));
  expect(followed).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  const paths = followed.mock.calls.map(([event]) => (event.target as HTMLAnchorElement).pathname).filter(Boolean);
  document.removeEventListener("click", followed);
  expect(paths).toEqual(["/other"]);
});

test("unsaved: asks before closing and before following a link", async () => {
  const close = vi.fn();
  function Screen() {
    const { guard, track, prompt } = useUnsaved();
    return <>{prompt}<a href="#/other">Other</a><button onClick={() => guard(close)}>Close it</button><Form fields={FORM} onSubmit={() => {}} submitLabel="Save" onDirtyChange={track("a")} /></>;
  }
  window.location.hash = "";
  render(<Screen />);
  type(/Name/, "Acme");
  click("Close it");
  expect(close).not.toHaveBeenCalled();
  click("Keep editing");
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  fireEvent.click(screen.getByText("Other"));
  expect(window.location.hash).toBe("");
  click("Discard");
  await waitFor(() => expect(window.location.hash).toBe("#/other"));
  type(/Name/, "");
  click("Close it");
  expect(close).toHaveBeenCalledTimes(1);
});

test("sign-in refuses everyone until it is connected, and keeps the spaces of a password", async () => {
  const submit = vi.fn(signIn);
  render(<SignIn title="Sign in" onSubmit={submit} />);
  type(/Email/, "a@b.example");
  type(/Password/, " secret ");
  click("Sign in");
  expect(await screen.findByText(/not connected to a server/)).toBeTruthy();
  expect(submit).toHaveBeenCalledWith({ email: "a@b.example", password: " secret " });
});

test("record form: follows what others change, and keeps what the person typed", async () => {
  const fields = [{ id: "status", label: "Status" }, { id: "notes", label: "Notes" }];
  const save = vi.fn(async () => {});
  const form = (record: Record<string, string>, refused?: string) => <RecordForm title="Visit" fields={fields} record={record} sync={{ saving: false, refused }} onSave={save} onRemove={async () => {}} onClose={() => {}} />;
  const { rerender } = render(form({ status: "Waiting", notes: "" }));
  await userEvent.type(screen.getByLabelText("Notes"), "Bring exams");
  rerender(form({ status: "Arrived", notes: "" }));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(save).toHaveBeenLastCalledWith({ status: "Arrived", notes: "Bring exams" });
  rerender(form({ status: "Arrived", notes: "Bring exams" }));
  // Refused: the record goes back, and what was typed stays to be corrected, until it is discarded.
  rerender(form({ status: "Arrived", notes: "" }, "Too long"));
  expect(screen.getByLabelText("Notes")).toHaveProperty("value", "Bring exams");
  rerender(form({ status: "Arrived", notes: "" }));
  expect(screen.getByLabelText("Notes")).toHaveProperty("value", "");
});
