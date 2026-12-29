import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Joins classes. When two of them conflict, the last one wins. */
export function cn(...values: ClassValue[]) {
  return twMerge(clsx(values));
}
