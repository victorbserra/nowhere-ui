import type { Meta } from "@storybook/react-vite";
import { useState } from "react";
import { BottomNav as BottomNavPart } from "@/ui/bottom-nav/bottom-nav";
import { CodeInput as CodeInputPart } from "@/ui/code-input/code-input";
import { ColorWheel as ColorWheelPart } from "@/ui/color-wheel/color-wheel";
import { ColorInput as ColorInputPart } from "@/ui/color-input/color-input";
import { InlineEdit as InlineEditPart } from "@/ui/inline-edit/inline-edit";
import { LoadMore as LoadMorePart } from "@/ui/load-more/load-more";
import { NumberInput as NumberInputPart } from "@/ui/number-input/number-input";
import { Range as RangePart } from "@/ui/range/range";
import { TagsInput as TagsInputPart } from "@/ui/tags-input/tags-input";
import { HouseIcon, ShoppingBagIcon, UserIcon } from "@phosphor-icons/react";

export default { title: "Elements/More" } satisfies Meta;

export const NumberInput = () => { const [value, set] = useState(2); return <NumberInputPart label="Quantity" value={value} onValueChange={set} min={1} max={9} />; };
export const CodeInput = () => { const [value, set] = useState("12"); return <CodeInputPart label="Code" value={value} onValueChange={set} />; };
export const TagsInput = () => { const [value, set] = useState(["oak", "chair"]); return <div className="max-w-md"><TagsInputPart label="Tags" value={value} onValueChange={set} /></div>; };
export const ColorWheel = () => {
  const [point, set] = useState({ hue: 220, radius: .75 });
  return <div className="max-w-xs space-y-4">
    <ColorWheelPart {...point} label="Hue" offsets={[0, 120, 240]} onValueChange={(hue, radius) => set({ hue, radius })} />
    <label>Chroma<input type="range" min={0} max={1} step={.01} value={point.radius} onChange={e => set({ ...point, radius: Number(e.target.value) })} /></label>
  </div>;
};
export const ColorInput = () => { const [value, set] = useState("#7A4B2A"); return <div className="max-w-xs"><ColorInputPart label="Brand" value={value} onValueChange={set} swatches={[{ name: "Oak", color: "#7A4B2A" }, { name: "Sea", color: "#1F6C9F" }]} /></div>; };
export const Range = () => { const [value, set] = useState<[number, number]>([20, 80]); return <div className="max-w-xs"><RangePart label="Price" value={value} onValueChange={set} format="currency" /></div>; };
export const InlineEdit = () => { const [value, set] = useState("Oak chair"); return <InlineEditPart label="Name" value={value} onSave={set} />; };
export const LoadMore = () => { const [count, set] = useState(3); return <div className="flex flex-col gap-3">{Array.from({ length: count }, (_, index) => <p key={index}>Item {index + 1}</p>)}<LoadMorePart more={count < 9} onLoad={async () => set(count + 3)} /></div>; };
export const BottomNav = () => <BottomNavPart label="Main" current="#home" items={[{ text: "Home", href: "#home", icon: <HouseIcon aria-hidden /> }, { text: "Shop", href: "#shop", icon: <ShoppingBagIcon aria-hidden /> }, { text: "Me", href: "#me", icon: <UserIcon aria-hidden /> }]} />;
