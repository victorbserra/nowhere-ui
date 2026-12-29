import { useLocale } from "@/lib/locale";
import { Avatar } from "@/ui/avatar/avatar";

export interface AvatarGroupProps {
  /** Who they are, for screen readers: "Team of this project". */
  label: string;
  items: { name: string; image?: string }[];
  /** How many to show before "+3". */
  max?: number;
  size?: "tiny" | "small" | "normal";
}

/** Several people in little room. */
export function AvatarGroup({ label, items, max = 4, size = "small" }: AvatarGroupProps) {
  const { formatNumber } = useLocale();
  const rest = items.length - max;
  return (
    <ul aria-label={label} className="flex items-center -space-x-2 rtl:space-x-reverse">
      {items.slice(0, max).map(({ name, image }) => <li key={name} title={name} className="flex rounded-full ring-2 ring-background"><Avatar name={name} src={image} size={size} /><span className="sr-only">{name}</span></li>)}
      {rest > 0 && <li className="ps-4 text-sm text-muted-foreground">+{formatNumber(rest)}<span className="sr-only">: {items.slice(max).map(({ name }) => name).join(", ")}</span></li>}
    </ul>
  );
}
