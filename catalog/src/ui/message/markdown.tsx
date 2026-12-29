import { memo } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { MessageFormat } from "@/ui/message/message";

export const PLUGINS = [remarkGfm];
export const COMPONENTS: Components = {
  a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4">{children}</a>,
  // Loading an image tells its server who is reading. A text the person did not write could use that to leak the conversation.
  img: ({ src, alt }) => <a href={typeof src === "string" ? src : undefined} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4">{alt || src}</a>,
  h1: ({ children }) => <h3 className="font-semibold">{children}</h3>,
  h2: ({ children }) => <h3 className="font-semibold">{children}</h3>,
  h3: ({ children }) => <h4 className="font-semibold">{children}</h4>,
  h4: ({ children }) => <h5 className="font-semibold">{children}</h5>,
  ul: ({ children }) => <ul className="list-disc space-y-1 ps-5">{children}</ul>,
  ol: ({ children, start }) => <ol start={start} className="list-decimal space-y-1 ps-5">{children}</ol>,
  blockquote: ({ children }) => <blockquote className="border-s-2 border-border ps-3 text-muted-foreground">{children}</blockquote>,
  code: ({ children }) => <code className="rounded-sm bg-subtle px-1 py-0.5 font-mono text-xs">{children}</code>,
  pre: ({ children }) => <pre tabIndex={0} className="overflow-x-auto rounded-md border border-border bg-subtle p-3 [&_code]:p-0">{children}</pre>,
  table: ({ children }) => <div tabIndex={0} role="group" className="overflow-x-auto"><table className="w-full border-collapse">{children}</table></div>,
  th: ({ children, style }) => <th style={style} className="border border-border px-3 py-1.5 text-start font-medium">{children}</th>,
  td: ({ children, style }) => <td style={style} className="border border-border px-3 py-1.5">{children}</td>,
};

/**
 * Cuts a text where one part cannot change how another is read. While an answer arrives, only its last part is read again.
 * Lists, quotes and indented lines stay with what comes before. A text with footnotes or link definitions is not cut.
 */
export function blocksOf(text: string) {
  if (/^ {0,3}\[[^\]]+\]:/m.test(text)) return [text];
  const blocks: string[] = [];
  let fence = "";
  let block: string[] = [];
  let blank = false;
  for (const line of text.split("\n")) {
    if (blank && !fence && line.trim() && !/^(\s|[-*+>] ?|\d+[.)])/.test(line)) { blocks.push(block.join("\n")); block = []; }
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark && !fence) fence = mark;
    else if (mark && mark.startsWith(fence) && !line.trim().slice(mark.length)) fence = "";
    block.push(line);
    blank = !line.trim();
  }
  return [...blocks, block.join("\n")];
}
const Block = memo(({ text }: { text: string }) => <Markdown remarkPlugins={PLUGINS} components={COMPONENTS}>{text}</Markdown>);

/** HTML in the text is shown as text, and never runs. */
export const markdown: MessageFormat = function MarkdownText({ text }) {
  return <div className="flex flex-col gap-3 leading-relaxed">{blocksOf(text).map((block, index) => <Block key={index} text={block} />)}</div>;
};
