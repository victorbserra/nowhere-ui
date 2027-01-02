import { CopyButton } from "@/ui/copy-button/copy-button";
import { cn } from "@/lib/cn";
import { useWords } from "./i18n";

export function Snippet({ text, wrap }: { text: string; wrap?: boolean }) {
  const { t } = useWords();
  return <div className="panel flex min-w-0 items-start gap-3 rounded-lg p-3"><pre tabIndex={0} aria-label={text.slice(0, 40)} className={cn("min-w-0 flex-1 overflow-x-auto py-1.5 text-xs leading-relaxed", wrap && "whitespace-pre-wrap [overflow-wrap:anywhere]")}>{text}</pre><CopyButton text={text} label={t("Copy")} /></div>;
}

export function McpSetup() {
  const {t}=useWords();
  return <div className="grid min-w-0 grid-cols-1 gap-3">
      <p>{t("Run one command in your terminal, then reopen your assistant. Skip this if already connected.")}</p>
      <b>Claude Code</b><Snippet wrap text="claude mcp add nowhere-ui -- npx -y nowhere-ui@latest mcp" />
      <b>Codex</b><Snippet wrap text="codex mcp add nowhere-ui -- npx -y nowhere-ui@latest mcp" />
      <Snippet wrap text={t("Ask your assistant to run describe_part with id grid. It should return the grid properties without editing files.")}/>
  </div>;
}
