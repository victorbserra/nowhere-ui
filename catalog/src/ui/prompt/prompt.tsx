import { PaperPlaneRight, Stop } from "@phosphor-icons/react";
import { useState, type SubmitEvent } from "react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Textarea } from "@/ui/textarea/textarea";

export interface PromptProps {
  onSend: (text: string) => void;
  onStop: () => void;
  running: boolean;
  /** Why nothing can be sent now. */
  blocked?: string;
}

/** Enter sends, and Shift + Enter starts a new line. */
export function Prompt({ onSend, onStop, running, blocked }: PromptProps) {
  const { t } = useLocale();
  const [text, setText] = useState("");
  const ready = !running && !blocked && text.trim() !== "";
  function submit(event?: SubmitEvent) {
    event?.preventDefault();
    if (!ready) return;
    onSend(text.trim());
    setText("");
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <div className="flex items-end gap-2">
        <Textarea
          rows={2}
          aria-label={t("message")}
          aria-describedby={blocked ? "prompt-blocked" : undefined}
          placeholder={t("message")}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // Enter also confirms a word in Japanese, Chinese and Korean keyboards.
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            submit();
          }}
          className="max-h-40 resize-none"
        />
        {running
          ? <Button size="icon" aria-label={t("stop")} onClick={onStop}><Stop weight="fill" aria-hidden /></Button>
          : <Button type="submit" tone="primary" size="icon" aria-label={t("send")} disabled={!ready}><PaperPlaneRight weight="fill" aria-hidden /></Button>}
      </div>
      {blocked && <p id="prompt-blocked" className="text-xs text-muted-foreground">{blocked}</p>}
    </form>
  );
}
