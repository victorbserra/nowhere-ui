import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { useLocale, type NumberFormat } from "@/lib/locale";

export interface CounterProps {
  value: number;
  format?: NumberFormat;
  /** Shorter, such as 1.2M. */
  compact?: boolean;
  prefix?: string;
  suffix?: string;
  /** Seconds. */
  duration?: number;
}

/** A number that counts up when it shows on the screen, and goes to the new value when it changes. The real one is always there for screen readers, and for who prefers less motion. */
export function Counter({ value, format, compact, prefix, suffix, duration = 1.2 }: CounterProps) {
  const { formatNumber } = useLocale();
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(0);
  const visible = useInView(ref, { once: true });
  const still = useReducedMotion();
  const final = formatNumber(value, format, compact);
  useEffect(() => {
    const node = ref.current;
    if (!node || !visible) return;
    if (still) { last.current = value; node.textContent = final; return; }
    const whole = Number.isInteger(value) && format !== "percent";
    const run = animate(last.current, value, { duration, ease: "easeOut", onUpdate: (now) => { last.current = now; node.textContent = formatNumber(whole ? Math.round(now) : now, format, compact); }, onComplete: () => { node.textContent = final; } });
    return () => run.stop();
  }, [visible, still, value, final, format, compact, duration, formatNumber]);
  return <span className="tabular-nums">{prefix}<span className="sr-only">{final}</span><span ref={ref} aria-hidden>{final}</span>{suffix}</span>;
}
