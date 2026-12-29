import { cn } from "@/lib/cn";

const lines = { solid: "border-solid", dashed: "border-dashed", dotted: "border-dotted" };

export interface DividerProps {
  label?: string;
  align?: "start" | "center" | "end";
  line?: keyof typeof lines;
}

/** Separates two subjects. With a `label`, it names what comes next. */
export function Divider({ label, align = "center", line = "solid" }: DividerProps) {
  const rule = cn("border-t border-border", lines[line]);
  if (!label) return <hr className={rule} />;
  return <div className="flex items-center gap-4 text-sm text-muted-foreground">{align !== "start" && <span aria-hidden className={cn("flex-1", rule)} />}{label}{align !== "end" && <span aria-hidden className={cn("flex-1", rule)} />}</div>;
}
