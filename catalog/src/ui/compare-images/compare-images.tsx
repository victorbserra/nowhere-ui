import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Image } from "@/ui/image/image";

export interface CompareImagesProps {
  /** What is compared, for screen readers. */
  label: string;
  before?: string;
  after?: string;
  beforeLabel: string;
  afterLabel: string;
  ratio?: "square" | "landscape" | "wide";
}

/** Two pictures of the same place. The person drags the line between them. */
export function CompareImages({ label, before, after, beforeLabel, afterLabel, ratio = "landscape" }: CompareImagesProps) {
  const [cut, setCut] = useState(50);
  const tag = "pointer-events-none absolute bottom-3 rounded-full bg-black/65 px-3 py-1 text-xs font-medium text-white";
  return (
    <div dir="ltr" className="relative overflow-hidden rounded-lg select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary">
      <Image src={after} alt={afterLabel} ratio={ratio} rounded={false} />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - cut}% 0 0)` }}><Image src={before} alt={beforeLabel} ratio={ratio} rounded={false} /></div>
      <span aria-hidden className={`${tag} left-3`}>{beforeLabel}</span><span aria-hidden className={`${tag} right-3`}>{afterLabel}</span>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: `${cut}%` }}><span className="absolute top-1/2 left-1/2 flex size-10 -translate-1/2 items-center justify-center rounded-full bg-white text-black shadow-lg"><CaretLeftIcon weight="bold" /><CaretRightIcon weight="bold" /></span></div>
      <input type="range" aria-label={label} min={0} max={100} value={cut} onChange={(event) => setCut(Number(event.target.value))} className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0" />
    </div>
  );
}
