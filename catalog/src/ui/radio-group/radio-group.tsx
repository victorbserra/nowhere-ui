import { RadioGroup as Radix } from "radix-ui";
import { useId } from "react";

export interface RadioGroupProps {
  options: { value: string; label: string; help?: string }[];
  value: string;
  onValueChange: (value: string) => void;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

/** One choice, with all the options in sight. */
export function RadioGroup({ options, value, onValueChange, ...props }: RadioGroupProps) {
  const id = useId();
  return (
    <Radix.Root value={value} onValueChange={onValueChange} className="flex flex-col gap-2" {...props}>
      {options.map((option, index) => (
        <label key={option.value} htmlFor={`${id}-${index}`} className="flex cursor-pointer items-start gap-3 rounded-md panel p-3 text-sm text-foreground has-data-[state=checked]:border-primary">
          <Radix.Item id={`${id}-${index}`} value={option.value} className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-input bg-card data-[state=checked]:border-primary"><Radix.Indicator className="size-2 rounded-full bg-primary" /></Radix.Item>
          <span>{option.label}{option.help && <span className="block text-muted-foreground">{option.help}</span>}</span>
        </label>
      ))}
    </Radix.Root>
  );
}
