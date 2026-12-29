import { useLocale } from "@/lib/locale";
import { Select } from "@/ui/select/select";
import type { FieldControl } from "@/ui/field/field";

export interface TimeInputProps extends Partial<FieldControl> {
  /** Only when there is no visible label. */
  "aria-label"?: string;
  /** "HH:MM" of 24 hours, or an empty string. */
  value: string;
  onValueChange: (time: string) => void;
  /** Minutes between two choices. */
  step?: number;
  min?: string;
  max?: string;
  /** Times that cannot be chosen, such as the ones already booked. They stay in the list, dimmed. */
  taken?: string[];
  placeholder?: string;
  /** Adds a first choice that empties the field, with this text. */
  emptyLabel?: string;
  disabled?: boolean;
}

const minutes = (time: string) => { const [hour, minute] = time.split(":").map(Number); return hour * 60 + minute; };

/** One of the times of a day, written the way the language does. The value is always of 24 hours. */
export function TimeInput({ step = 30, min = "00:00", max = "23:59", taken = [], ...props }: TimeInputProps) {
  const { locale } = useLocale();
  const format = new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone: "UTC" });
  const [first, last] = [minutes(min), minutes(max)];
  const options = Array.from({ length: Math.max(0, Math.floor((last - first) / step) + 1) }, (_, index) => {
    const at = first + index * step;
    const value = `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;
    return { value, label: format.format(at * 60_000), disabled: taken.includes(value) };
  });
  return <Select {...props} options={options} />;
}
