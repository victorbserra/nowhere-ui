import { useRef, type PointerEvent } from "react";

export interface ColorWheelProps {
  /** Accessible name for the hue control. */
  label: string;
  /** Hue in degrees. The zero of the OKLCH spectrum is at twelve o'clock. */
  hue: number;
  /** Relative chroma from 0 in the center to 1 at the rim. */
  radius: number;
  /** Other handles rotate with the first. Angles are relative to the base. */
  offsets?: readonly number[];
  colors?: readonly string[];
  onValueChange: (hue: number, radius: number) => void;
}

const angle = (h: number) => ((h % 360) + 360) % 360;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const spectrum = "conic-gradient(" + Array.from({ length: 73 }, (_, i) => "oklch(73% 0.21 " + i * 5 + ")").join(",") + ")";
export function wheelPoint(degrees: number, distance: number) {
  const radians = degrees * Math.PI / 180;
  return [50 + Math.sin(radians) * distance, 50 - Math.cos(radians) * distance];
}

/** A controlled hue wheel. The caller decides lightness, gamut mapping and color roles. */
export function ColorWheel({ label, hue, radius, offsets = [0], colors, onValueChange }: ColorWheelProps) {
  const handle = useRef(0);
  const points = offsets.map(offset => wheelPoint(hue + offset, 45 * clamp(radius)));
  function pick(event: PointerEvent<HTMLDivElement>, start: boolean) {
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = (event.clientX - box.left) / box.width * 100 - 50;
    const y = (event.clientY - box.top) / box.height * 100 - 50;
    if (start) {
      let nearest = 6;
      handle.current = 0;
      points.forEach(([px, py], i) => {
        const d = Math.hypot(px - 50 - x, py - 50 - y);
        if (d < nearest) { handle.current = offsets[i]; nearest = d; }
      });
    }
    const d = Math.hypot(x, y);
    onValueChange(d < 1 ? hue : angle(Math.atan2(x, -y) * 180 / Math.PI - handle.current), d < 1 ? 0 : clamp(d / 45));
  }
  return <div role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={359}
    aria-valuenow={Math.round(angle(hue)) % 360} aria-valuetext={Math.round(angle(hue)) % 360 + "°"}
    className="relative aspect-square w-full cursor-crosshair touch-none rounded-full outline-offset-4 select-none focus-visible:outline-2 focus-visible:outline-primary"
    style={{ background: "radial-gradient(circle closest-side, oklch(98% 0 0), transparent)," + spectrum }}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pick(e, true);
    }}
    onPointerMove={e => { if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId)) pick(e, false); }}
    onKeyDown={e => {
      const step = e.shiftKey ? 15 : 1;
      const next: Record<string, number> = { ArrowRight: hue + step, ArrowLeft: hue - step, ArrowUp: hue + step, ArrowDown: hue - step, Home: 0, End: 359 };
      if (!Object.hasOwn(next, e.key)) return;
      e.preventDefault();
      onValueChange(angle(next[e.key]), radius);
    }}>
    <svg viewBox="0 0 100 100" className="pointer-events-none size-full" aria-hidden>
      <g stroke="var(--foreground)" strokeWidth=".7" fill="none">
        {points.map(([x, y], i) => <line key={i} x1="50" x2={x} y1="50" y2={y} />)}
        <circle cx="50" cy="50" r="1" fill="var(--background)" />
      </g>
      {points.map(([x, y], i) => <g key={i}>
        <circle cx={x} cy={y} r={i ? 3.2 : 4.4} fill={colors?.[i] ?? "var(--card)"} stroke="var(--foreground)" strokeWidth="1.6" />
        <circle cx={x} cy={y} r={i ? 3.2 : 4.4} fill="none" stroke="var(--background)" strokeWidth=".9" />
      </g>).reverse()}
    </svg>
  </div>;
}