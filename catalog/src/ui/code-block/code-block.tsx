import { CopyButton } from "@/ui/copy-button/copy-button";

/** Code or a command, ready to copy. */
export function CodeBlock({ code, title }: { code: string; title?: string }) {
  return (
    <figure className="min-w-0 overflow-hidden rounded-lg panel">
      <figcaption className="flex items-center justify-between gap-4 border-b border-border px-4 py-2 text-sm text-muted-foreground"><span className="truncate">{title}</span><CopyButton text={code} /></figcaption>
      <pre tabIndex={0} className="overflow-x-auto p-4 text-sm leading-relaxed text-foreground"><code>{code}</code></pre>
    </figure>
  );
}
