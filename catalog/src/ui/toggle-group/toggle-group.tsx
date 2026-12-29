import { ToggleGroup as Radix } from "radix-ui";

/** Switches between two to four ways of seeing the same thing. */
export function ToggleGroup({ label, options, value, onValueChange }: { label: string; options: { value: string; label: string }[]; value: string; onValueChange: (value: string) => void }) {
  return (
    <Radix.Root type="single" aria-label={label} value={value} onValueChange={(next) => next && onValueChange(next)} className="inline-flex w-fit rounded-md border border-input bg-card p-0.5">
      {options.map((option) => <Radix.Item key={option.value} value={option.value} className="h-8 rounded-sm px-3 text-sm text-muted-foreground hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">{option.label}</Radix.Item>)}
    </Radix.Root>
  );
}
