import { CalendarBlank, Check } from "@phosphor-icons/react";
import { useState } from "react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Calendar, toDate, toDay } from "@/ui/calendar/calendar";
import { Popover } from "@/ui/popover/popover";

/** Both days are included. Empty means all time. */
export interface Period {
  from?: string;
  to?: string;
}

export interface PeriodPickerProps {
  value: Period;
  onValueChange: (period: Period) => void;
  /** Presets count back from this day. Default: today. */
  today?: string;
}

function daysBefore(day: string, count: number) {
  const date = toDate(day)!;
  date.setDate(date.getDate() - count);
  return toDay(date);
}

/** The period of the same length right before this one. */
export function previousPeriod({ from, to }: Period): Period | null {
  if (!from || !to) return null;
  const length = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
  return { from: daysBefore(from, length), to: daysBefore(from, 1) };
}

export const inPeriod = (day: unknown, { from, to }: Period) =>
  !from && !to ? true : typeof day === "string" && (!from || day >= from) && (!to || day <= to);

export function PeriodPicker({ value, onValueChange, today = toDay(new Date()) }: PeriodPickerProps) {
  const { t, formatDate } = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Period | null>(null);
  const presets: { label: string; period: Period }[] = [
    ...[30, 90].map((n) => ({ label: t("lastDays", { n }), period: { from: daysBefore(today, n - 1), to: today } })),
    { label: t("thisYear"), period: { from: `${today.slice(0, 4)}-01-01`, to: today } },
    { label: t("allTime"), period: {} },
  ];
  const active = presets.find(({ period }) => period.from === value.from && period.to === value.to);
  const text = active?.label ?? [value.from, value.to].map((day) => (day ? formatDate(day) : "…")).join(" – ");
  function choose(period: Period) {
    onValueChange(period);
    setOpen(false);
  }
  return (
    <Popover label={t("period")} open={open} onOpenChange={(next) => { setOpen(next); setDraft(null); }} trigger={<Button aria-label={`${t("period")}: ${text}`}><CalendarBlank aria-hidden />{text}</Button>}>
      <ul className="flex flex-col">
        {presets.map(({ label, period }) => (
          <li key={label}>
            <Button tone="quiet" className="w-full justify-between" aria-pressed={active?.label === label} onClick={() => choose(period)}>{label}{active?.label === label && <Check aria-hidden weight="bold" />}</Button>
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t border-border pt-3 text-xs font-medium text-muted-foreground">{t("customRange")}</p>
      <Calendar
        mode="range"
        defaultMonth={toDate(value.to ?? today)}
        selected={draft ? { from: toDate(draft.from), to: toDate(draft.to) } : { from: toDate(value.from), to: toDate(value.to) }}
        onDayClick={(date) => {
          const day = toDay(date);
          if (!draft?.from) setDraft({ from: day });
          else choose(day < draft.from ? { from: day, to: draft.from } : { from: draft.from, to: day });
        }}
      />
    </Popover>
  );
}
