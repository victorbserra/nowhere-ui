import { Funnel } from "@phosphor-icons/react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Drawer } from "@/ui/drawer/drawer";
import { Field } from "@/ui/field/field";
import { inPeriod, PeriodPicker, type Period } from "@/ui/period/period";
import { Select } from "@/ui/select/select";

export interface FilterChoice {
  id: string;
  label: string;
  options: string[];
}

export interface FilterValues {
  period: Period;
  /** Selected option by filter id. Empty or missing means all. */
  choices: Record<string, string>;
}

export interface FilterBarProps {
  value: FilterValues;
  onValueChange: (value: FilterValues) => void;
  choices?: FilterChoice[];
  /** Hides the period when the data has no date. Default: true. */
  period?: boolean;
  today?: string;
}

/** Filters everything on the screen, so it sits above all of it. */
export function FilterBar({ value, onValueChange, choices = [], period = true, today }: FilterBarProps) {
  const { t } = useLocale();
  const count = Object.values(value.choices).filter(Boolean).length + (value.period.from || value.period.to ? 1 : 0);
  const controls = (
    <>
      {period && <PeriodPicker value={value.period} today={today} onValueChange={(next) => onValueChange({ ...value, period: next })} />}
      {choices.map(({ id, label, options }) => (
        <Field key={id} label={label} className="md:flex-row md:items-center">
          {(control) => <Select {...control} className="md:max-w-52" value={value.choices[id] ?? ""} onValueChange={(next) => onValueChange({ ...value, choices: { ...value.choices, [id]: next } })} options={[{ value: "", label: t("all") }, ...options.map((option) => ({ value: option, label: option }))]} />}
        </Field>
      ))}
      {count > 0 && <Button tone="quiet" onClick={() => onValueChange({ period: {}, choices: {} })}>{t("clear")}</Button>}
    </>
  );
  return (
    <div role="group" aria-label={t("filters")}>
      <div className="hidden flex-wrap items-center gap-x-4 gap-y-2 md:flex">{controls}</div>
      <div className="md:hidden">
        <Drawer title={t("filters")} trigger={<Button className="w-full"><Funnel aria-hidden />{t("filters")}{count > 0 && ` (${count})`}</Button>}>{controls}</Drawer>
      </div>
    </div>
  );
}

/** `periodField` is the date column. Leave it out when the data has no date. */
export function filterRows<T extends Record<string, unknown>>(rows: T[], { period, choices }: FilterValues, periodField?: string) {
  const active = Object.entries(choices).filter(([, choice]) => choice);
  return rows.filter((row) => (!periodField || inPeriod(row[periodField], period)) && active.every(([field, choice]) => String(row[field]) === choice));
}
