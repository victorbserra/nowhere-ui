import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";

/** Copies a text, and says that it did. */
export function CopyButton({ text, label }: { text: string; label?: string }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return <Button size="sm" onClick={copy}>{copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}<span aria-live="polite">{copied ? t("copied") : label ?? t("copy")}</span></Button>;
}
