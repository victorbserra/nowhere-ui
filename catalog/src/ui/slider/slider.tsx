import { Slider as Radix } from "radix-ui";

export interface SliderProps {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

/** Picks a rough amount. For an exact number, use an input. */
export function Slider({ label, value, onValueChange, ...range }: SliderProps) {
  return (
    <Radix.Root value={[value]} onValueChange={([next]) => onValueChange(next)} className="relative flex h-6 w-full touch-none items-center" {...range}>
      <Radix.Track className="relative h-1.5 flex-1 rounded-full bg-subtle"><Radix.Range className="absolute h-full rounded-full bg-primary" /></Radix.Track>
      <Radix.Thumb aria-label={label} className="block size-5 rounded-full border-2 border-primary bg-card shadow-(--lift) transition-[scale] hover:scale-110" />
    </Radix.Root>
  );
}
