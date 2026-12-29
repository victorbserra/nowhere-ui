import type { TableFeature } from "@/ui/table/table";

/** In a narrow place, each row becomes a card, with the name of the column next to each value. */
export const stack: TableFeature = {
  id: "stack",
  scrollClassName: "@container @max-xl:[&_thead]:sr-only @max-xl:[&_tbody]:block @max-xl:[&_tfoot]:block @max-xl:[&_tr]:block @max-xl:[&_tr]:py-2 @max-xl:[&_td]:flex @max-xl:[&_td]:w-full @max-xl:[&_td]:items-baseline @max-xl:[&_td]:justify-between @max-xl:[&_td]:gap-4 @max-xl:[&_td]:py-1.5 @max-xl:[&_td]:text-end @max-xl:[&_td[data-label]]:before:shrink-0 @max-xl:[&_td[data-label]]:before:text-xs @max-xl:[&_td[data-label]]:before:text-muted-foreground @max-xl:[&_td[data-label]]:before:content-[attr(data-label)]",
};
