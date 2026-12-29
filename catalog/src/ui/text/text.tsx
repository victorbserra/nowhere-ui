import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const sizes = { small: "text-sm", normal: "text-base", large: "text-lg sm:text-xl" };
const tones = { normal: "text-foreground", muted: "text-muted-foreground", primary: "text-primary", danger: "text-danger", success: "text-success" };

/** One paragraph. Lines stop at a length that is easy to read. */
export function Text({ size = "normal", tone = "normal", align = "start", strong, children }: { size?: keyof typeof sizes; tone?: keyof typeof tones; align?: "start" | "center"; strong?: boolean; children: ReactNode }) {
  return <p className={cn("max-w-prose leading-relaxed text-pretty", sizes[size], tones[tone], align === "center" && "mx-auto text-center", strong && "font-medium")}>{children}</p>;
}
