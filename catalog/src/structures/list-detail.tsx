import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { PresenceProps, SplitPanelProps } from "@/lib/parts";

export interface ListDetailProps {
  header?: ReactNode;
  filters?: ReactNode;
  /** Problems with the data. Stays in sight when the open record takes the place of the list. */
  notice?: ReactNode;
  list?: ReactNode;
  /** The open record, or `null`. */
  detail?: ReactNode;
  /** Changes when another record opens. Moves the focus there, and back to the list on close. */
  detailKey?: string | number;
  /** Pass `SplitPanel` to let people choose the width of the record. */
  split?: ComponentType<SplitPanelProps>;
  /** Pass `Presence` to animate the record when it opens and closes. */
  presence?: ComponentType<PresenceProps>;
}

// Below the header of the app, which stays on top.
const STICKY = "min-w-0 scroll-mt-20 lg:sticky lg:top-20";

/** For finding a record and working on it. On small screens, the open record takes the place of the list. */
export function ListDetail({ header, filters, notice, list, detail, detailKey, split: Split, presence: Presence }: ListDetailProps) {
  const listArea = useRef<HTMLDivElement>(null);
  const detailArea = useRef<HTMLDivElement>(null);
  const last = useRef(detailKey);
  const open = Boolean(detail);
  useEffect(() => {
    if (last.current === detailKey) return;
    last.current = detailKey;
    // While the record leaves the screen, it is still there: `open` tells which one is meant.
    (open ? detailArea : listArea).current?.focus();
  }, [detailKey, open]);
  const start = (
    <div ref={listArea} tabIndex={-1} className={cn("flex min-w-0 flex-col gap-6 outline-none", open && "max-lg:hidden")}>
      {header}
      {filters}
      {list}
    </div>
  );
  const panel = open && <div ref={detailArea} tabIndex={-1} className={cn("outline-none", STICKY)}>{detail}</div>;
  const end = Presence ? <Presence id="detail" appear={Boolean(Split)} className={STICKY}>{panel}</Presence> : panel;
  return (
    <div className="flex flex-col gap-6">
      {notice}
      {Split ? <Split id="list-detail" start={start} end={open && end} /> : <div className={cn("relative grid items-start gap-6", open && "lg:grid-cols-[minmax(0,1fr)_24rem]")}>{start}{end}</div>}
    </div>
  );
}
