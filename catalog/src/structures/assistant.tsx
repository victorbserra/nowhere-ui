import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { PresenceProps, SplitPanelProps } from "@/lib/parts";

export interface AssistantFrameProps {
  header?: ReactNode;
  notice?: ReactNode;
  conversation?: ReactNode;
  /** Something the assistant produced, or `null`. */
  result?: ReactNode;
  /** Changes when another result opens. Moves the focus there, and back to the conversation on close. */
  resultKey?: string;
  /** Pass `SplitPanel` to let people choose the width of the result. */
  split?: ComponentType<SplitPanelProps>;
  /** Pass `Presence` to animate the result when it opens and closes. */
  presence?: ComponentType<PresenceProps>;
}

const SIDE = "h-full min-h-0 min-w-0 overflow-y-auto";

/** For working with an assistant. The conversation scrolls inside the screen. On small screens, an open result takes its place. */
export function AssistantFrame({ header, notice, conversation, result, resultKey, split: Split, presence: Presence }: AssistantFrameProps) {
  const talk = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const last = useRef(resultKey);
  const open = Boolean(result);
  useEffect(() => {
    if (last.current === resultKey) return;
    last.current = resultKey;
    // While the result leaves the screen, it is still there: `open` tells which one is meant.
    (open ? side : talk).current?.focus();
  }, [resultKey, open]);
  const start = <div ref={talk} tabIndex={-1} className={cn("mx-auto h-full min-h-0 w-full min-w-0 max-w-3xl outline-none", open && "max-lg:hidden")}>{conversation}</div>;
  const panel = open && <div ref={side} tabIndex={-1} className={cn("outline-none", SIDE)}>{result}</div>;
  const end = Presence ? <Presence id="result" appear={Boolean(Split)} className="h-full min-h-0 min-w-0">{panel}</Presence> : panel;
  return (
    <div className="flex h-[calc(100dvh-6.5rem)] min-h-96 flex-col gap-4">
      {header}
      {notice}
      {Split
        ? <div className="min-h-0 flex-1"><Split id="assistant" fill start={start} end={open && end} /></div>
        : <div className={cn("relative grid min-h-0 flex-1 gap-6", open && "lg:grid-cols-2")}>{start}{end}</div>}
    </div>
  );
}
