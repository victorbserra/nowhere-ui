import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const sizes = { small: "[&_svg]:size-4", normal: "[&_svg]:size-6", large: "[&_svg]:size-10" };

/** An icon on its own. With a `label` it says something; without it, it is decoration. */
export function Icon({ icon, size = "normal", framed, label }: { icon: ReactNode; size?: keyof typeof sizes; framed?: boolean; label?: string }) {
  return <span {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} className={cn("inline-flex shrink-0 items-center justify-center self-start text-primary", sizes[size], framed && (size === "small" ? "rounded-md bg-primary/12 p-2" : "rounded-lg bg-primary/12 p-3"))}>{icon}</span>;
}
