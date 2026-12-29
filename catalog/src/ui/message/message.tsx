import { memo, type ComponentType } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

/** Draws the text of the assistant. Import `markdown` to show headings, lists, tables and code. */
export type MessageFormat = ComponentType<{ text: string }>;

export interface MessageProps {
  role: "user" | "assistant";
  text: string;
  format?: MessageFormat;
}

/** Only the message that changed is drawn again while an answer arrives. */
export const Message = memo(function Message({ role, text, format: Format }: MessageProps) {
  const { t } = useLocale();
  const mine = role === "user";
  return (
    <div className={cn("min-w-0 text-sm break-words text-foreground", mine && "ms-auto max-w-[85%] rounded-lg bg-subtle px-4 py-3")}>
      <span className="sr-only">{t(mine ? "you" : "assistant")}: </span>
      {Format && !mine ? <Format text={text} /> : <p className="whitespace-pre-wrap">{text}</p>}
    </div>
  );
});
