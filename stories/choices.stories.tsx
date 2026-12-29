import type { Meta } from "@storybook/react-vite";
import { useState } from "react";
import { Combobox as ComboboxPart } from "@/ui/combobox/combobox";
import { RadioGroup as RadioGroupPart } from "@/ui/radio-group/radio-group";
import { Slider as SliderPart } from "@/ui/slider/slider";
import { ToggleGroup as ToggleGroupPart } from "@/ui/toggle-group/toggle-group";

export default { title: "Elements/Choices" } satisfies Meta;

const PLACES = ["Lisbon", "Porto", "Recife", "São Paulo", "Turin", "Zürich"].map((label) => ({ value: label, label }));

export const Combobox = () => { const [value, set] = useState("Recife"); return <div className="max-w-xs"><ComboboxPart aria-label="City" options={PLACES} value={value} onValueChange={set} /></div>; };
export const RadioGroup = () => { const [value, set] = useState("a"); return <RadioGroupPart aria-label="Delivery" value={value} onValueChange={set} options={[{ value: "a", label: "At home", help: "In two days" }, { value: "b", label: "At the shop" }]} />; };
export const Slider = () => { const [value, set] = useState(40); return <div className="max-w-xs"><SliderPart label="Size" value={value} onValueChange={set} /></div>; };
export const ToggleGroup = () => { const [value, set] = useState("list"); return <ToggleGroupPart label="View" value={value} onValueChange={set} options={[{ value: "list", label: "List" }, { value: "map", label: "Map" }]} />; };
