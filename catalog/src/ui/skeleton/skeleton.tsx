import { cn } from "@/lib/cn";

/** Give it the final size of the content, so the page does not jump. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-lg bg-subtle", className)} />;
}
