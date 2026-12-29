import type { ReactNode } from "react";

/** The same words always give the same number. */
function hash(text: string) {
  let value = 7;
  for (const letter of text) value = (value * 31 + letter.codePointAt(0)!) >>> 0;
  return value;
}
const ink = (strength: number) => `color-mix(in oklab, var(--primary) ${strength}%, var(--card))`;

const drawings: ReactNode[] = [
  <><circle cx="290" cy="105" r="46" fill={ink(70)} /><path d="M0 190C70 140 130 150 190 185S320 230 400 165V300H0Z" fill={ink(32)} /><path d="M0 225C60 195 140 260 220 225S350 190 400 220V300H0Z" fill={ink(52)} /><path d="M0 268C90 235 170 285 260 262S370 250 400 262V300H0Z" fill={ink(82)} /></>,
  <><path d="M70 300V170a90 90 0 0 1 180 0V300Z" fill={ink(30)} /><path d="M105 300V175a55 55 0 0 1 110 0V300Z" fill={ink(58)} /><path d="M138 300V182a22 22 0 0 1 44 0V300Z" fill={ink(88)} /><path d="M250 300V220a50 50 0 0 1 100 0V300Z" fill={ink(44)} /><circle cx="300" cy="90" r="26" fill={ink(75)} /></>,
  <>{[[0, 0, 0, 34], [100, 0, 1, 60], [200, 0, 3, 24], [300, 0, 2, 78], [0, 100, 2, 70], [100, 100, 0, 22], [200, 100, 1, 84], [300, 100, 3, 40], [0, 200, 1, 28], [100, 200, 3, 74], [200, 200, 2, 46], [300, 200, 0, 62]].map(([x, y, turn, strength]) => <path key={`${x}-${y}`} d="M-50-50H50A100 100 0 0 1-50 50Z" transform={`translate(${x + 50} ${y + 50}) rotate(${turn * 90})`} fill={ink(strength)} />)}</>,
  <><ellipse cx="200" cy="262" rx="120" ry="20" fill={ink(28)} /><ellipse cx="200" cy="232" rx="82" ry="34" fill={ink(84)} /><ellipse cx="206" cy="178" rx="62" ry="27" fill={ink(56)} /><ellipse cx="194" cy="133" rx="44" ry="21" fill={ink(38)} /><ellipse cx="202" cy="97" rx="25" ry="16" fill={ink(72)} /></>,
  <>{[0, 1, 2, 3, 4, 5].map((n) => <circle key={n} cx="400" cy="300" r={330 - n * 52} fill={ink(20 + n * 14)} />)}<circle cx="86" cy="84" r="30" fill={ink(66)} /></>,
  <><path d="M150 262V170c0-26 24-34 24-62V74h52v34c0 28 24 36 24 62v92a14 14 0 0 1-14 14h-72a14 14 0 0 1-14-14Z" fill={ink(66)} /><path d="M200 74C196 40 170 26 146 22c2 28 20 48 54 52ZM202 74c0-40 26-58 56-60-2 34-22 56-56 60Z" fill={ink(42)} /><path d="M0 276H400V300H0Z" fill={ink(30)} /></>,
];

/** Holds the place of a picture that is missing. Each `seed` gets its own drawing, in the colors of the theme. */
export function Art({ seed }: { seed: string }) {
  const number = hash(seed);
  return (
    <svg aria-hidden viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="size-full" style={{ background: ink(12), filter: `hue-rotate(${(number % 7) * 7 - 21}deg)`, scale: number & 64 ? "-1 1" : undefined }}>{drawings[number % drawings.length]}</svg>
  );
}
