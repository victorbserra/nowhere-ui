import { useId } from "react";

export interface SparklineProps {
  /** Oldest first. */
  values: number[];
  /** What it shows, for screen readers. Without it, it is decoration beside a number. */
  label?: string;
  /** Paints below the line. */
  area?: boolean;
  look?: "line" | "bars";
}

/** The shape of a change, without axes. When people need the numbers, use a chart. */
export function Sparkline({ values, label, area, look = "line" }: SparklineProps) {
  const id = useId();
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const y = (value: number) => (high === low ? 20 : 36 - ((value - low) / (high - low)) * 32);
  const step = 100 / Math.max(1, values.length - 1);
  const line = values.map((value, i) => `${i ? "L" : "M"}${(i * step).toFixed(2)} ${y(value).toFixed(2)}`).join("");
  return (
    <svg {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} viewBox="0 0 100 40" preserveAspectRatio="none" className="h-10 w-full text-primary">
      {look === "bars"
        ? values.map((value, i) => { const wide = 100 / values.length; const top = high > 0 ? 40 - (Math.max(0, value) / high) * 38 : 39; return <rect key={i} x={i * wide + wide * 0.15} y={top} width={wide * 0.7} height={40 - top} fill="currentColor" opacity={i === values.length - 1 ? 1 : 0.45} />; })
        : <>
            {area && <><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity="0.28" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs><path d={`${line}V40H0Z`} fill={`url(#${id})`} /></>}
            <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </>}
    </svg>
  );
}
