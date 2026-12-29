import { Avatar as Radix } from "radix-ui";
import { cn } from "@/lib/cn";

const sizes = { tiny: "size-6 text-[0.625rem]", small: "size-8 text-xs", normal: "size-10 text-sm", large: "size-20 text-xl" };
const states = { online: "bg-success", away: "bg-warning", busy: "bg-danger", offline: "bg-input" };
const initials = (name: string) => name.trim().split(/\s+/).filter((_, i, all) => i === 0 || i === all.length - 1).map((part) => Array.from(part)[0]).join("").toUpperCase();

export interface AvatarProps {
  name: string;
  src?: string;
  size?: keyof typeof sizes;
  /** square suits companies and projects. */
  shape?: "round" | "square";
  /** A colored point. Write the state beside it too: color alone says nothing to some people. */
  state?: keyof typeof states;
}

/** A person. The initials show while the picture loads, or when there is none. The name must be written beside it. */
export function Avatar({ name, src, size = "normal", shape = "round", state }: AvatarProps) {
  return (
    <span aria-hidden className={cn("relative inline-flex shrink-0", sizes[size])}>
      <Radix.Root className={cn("inline-flex size-full items-center justify-center overflow-hidden bg-[color-mix(in_oklab,var(--primary)_16%,var(--card))] font-medium text-foreground", shape === "round" ? "rounded-full" : "rounded-md")}>
        {src && <Radix.Image src={src} alt="" className="size-full object-cover" />}
        <Radix.Fallback>{initials(name)}</Radix.Fallback>
      </Radix.Root>
      {state && <span className={cn("absolute end-0 bottom-0 size-1/4 min-h-2.5 min-w-2.5 rounded-full border-2 border-card", states[state])} />}
    </span>
  );
}
