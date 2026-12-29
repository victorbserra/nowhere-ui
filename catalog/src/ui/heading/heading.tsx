import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const sizes = { small: "text-lg", normal: "text-2xl", large: "text-3xl sm:text-4xl", display: "text-4xl sm:text-5xl lg:text-6xl" };

/** `level` is the place in the outline of the page, and `size` is only how it looks. */
export function Heading({ level = 2, size = "normal", align = "start", children }: { level?: 1 | 2 | 3 | 4; size?: keyof typeof sizes; align?: "start" | "center"; children: ReactNode }) {
  const Tag = `h${level}` as const;
  return <Tag className={cn("font-heading leading-tight font-semibold tracking-[-0.02em] text-balance text-foreground", sizes[size], align === "center" && "text-center")}>{children}</Tag>;
}
