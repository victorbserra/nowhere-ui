import type { Meta } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "@/ui/button/button";
import { Card } from "@/ui/card/card";
import { Command as CommandPart } from "@/ui/command/command";
import { Dialog as DialogPart } from "@/ui/dialog/dialog";
import { Drawer as DrawerPart } from "@/ui/drawer/drawer";
import { Popover as PopoverPart } from "@/ui/popover/popover";
import { Presence as PresencePart } from "@/ui/presence/presence";
import { SplitPanel as SplitPanelPart } from "@/ui/split-panel/split-panel";
import { notify, Toaster } from "@/ui/toast/toast";
import { Tooltip as TooltipPart } from "@/ui/tooltip/tooltip";

export default { title: "Elements/Layers" } satisfies Meta;

const OPTIONS = ["Customers", "Import customers", "Configurações"].map((label) => ({ id: label, label, group: "Screens", run: () => {} }));

export const Command = () => { const [open, setOpen] = useState(false); return <><Button onClick={() => setOpen(true)}>Find</Button><CommandPart open={open} onOpenChange={setOpen} options={OPTIONS} /></>; };
export const Dialog = () => { const [open, setOpen] = useState(false); return <><Button onClick={() => setOpen(true)}>Open</Button><DialogPart open={open} onOpenChange={setOpen} title="Send the invoice?" description="Acme Foods will get an email." actions={<Button tone="primary" onClick={() => setOpen(false)}>Send</Button>} /></>; };
export const Drawer = () => <DrawerPart title="Filters" trigger={<Button>Filters</Button>}><p className="text-sm">Content</p></DrawerPart>;
export const Popover = () => <PopoverPart label="Details" trigger={<Button>Details</Button>}><p className="p-3 text-sm">Content</p></PopoverPart>;
export const Presence = () => { const [open, setOpen] = useState(true); return <div className="relative grid gap-4"><Button className="justify-self-start" onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"}</Button><PresencePart id="card">{open && <Card title="Record"><p className="text-sm">Enters and leaves</p></Card>}</PresencePart></div>; };
export const SplitPanel = () => <div className="h-64"><SplitPanelPart id="story" fill start={<Card title="List"><p className="text-sm">Drag the line, or use the arrow keys on it.</p></Card>} end={<Card title="Record"><p className="text-sm">Content</p></Card>} /></div>;
export const Toast = () => <><div className="flex gap-3"><Button onClick={() => notify("The report is ready")}>Notify</Button><Button onClick={() => notify("1 record deleted", { label: "Undo", run: async () => {}, failed: "Could not undo" })}>With undo</Button></div><Toaster /></>;
export const Tooltip = () => <TooltipPart text="Copies the address"><Button>Copy</Button></TooltipPart>;
