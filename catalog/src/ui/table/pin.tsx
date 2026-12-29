import type { TableFeature } from "@/ui/table/table";

/** The first column stays while the others scroll sideways. */
export const pin: TableFeature = {
  id: "pin",
  scrollClassName: "[&_[data-first]]:sticky [&_[data-first]]:start-0 [&_[data-first]]:z-1 [&_[data-first]]:border-e [&_[data-first]]:border-border [&_[data-first]]:bg-card",
};
