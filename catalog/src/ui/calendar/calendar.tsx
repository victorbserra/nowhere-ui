import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { DayPicker, type DayPickerProps } from "react-day-picker";
import { useLocale } from "@/lib/locale";

/** Days travel as "YYYY-MM-DD". A Date would carry a time zone that can shift the day. */
export const toDate = (day?: string) => (day ? new Date(`${day}T00:00:00`) : undefined);
export const toDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const cell = "size-10 text-center text-sm";

export function Calendar(props: DayPickerProps) {
  const { formatDate, t } = useLocale();
  const write = (options: Intl.DateTimeFormatOptions) => (date: Date) => formatDate(toDay(date), options);
  return (
    <DayPicker
      {...props}
      formatters={{ formatCaption: write({ month: "long", year: "numeric" }), formatWeekdayName: write({ weekday: "narrow" }) }}
      labels={{ labelDayButton: write({ dateStyle: "full" }), labelWeekday: write({ weekday: "long" }), labelPrevious: () => t("previousMonth"), labelNext: () => t("nextMonth") }}
      components={{ Chevron: ({ orientation }) => (orientation === "left" ? <CaretLeft aria-hidden className="size-4 rtl:rotate-180" /> : <CaretRight aria-hidden className="size-4 rtl:rotate-180" />) }}
      classNames={{
        root: "relative w-fit",
        month_caption: "flex h-10 items-center justify-center text-sm font-medium",
        nav: "absolute inset-x-0 top-0 flex h-10 items-center justify-between",
        button_previous: "grid size-10 place-items-center rounded-md hover:bg-subtle aria-disabled:opacity-40",
        button_next: "grid size-10 place-items-center rounded-md hover:bg-subtle aria-disabled:opacity-40",
        weekday: `${cell} font-normal text-muted-foreground`,
        day: `${cell} p-0`,
        day_button: "size-10 rounded-md hover:bg-subtle disabled:hover:bg-transparent",
        today: "font-bold underline underline-offset-4",
        outside: "text-muted-foreground",
        disabled: "opacity-40",
        selected: "[&>button]:bg-primary [&>button]:text-primary-foreground",
        range_middle: "bg-subtle [&>button]:bg-transparent [&>button]:text-foreground",
      }}
    />
  );
}
