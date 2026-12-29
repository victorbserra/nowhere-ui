import Markdown, { type Components } from "react-markdown";
import { COMPONENTS, PLUGINS } from "@/ui/message/markdown";

/** You wrote this text, so its titles count in the page and its pictures load. */
const OWN: Components = {
  ...COMPONENTS,
  a: ({ href, children }) => <a href={href} className="font-medium text-primary underline underline-offset-4">{children}</a>,
  img: ({ src, alt }) => <img src={src} alt={alt} loading="lazy" className="w-full rounded-lg" />,
  h1: ({ children }) => <h2 className="mt-4 font-heading text-2xl font-semibold">{children}</h2>,
  h2: ({ children }) => <h2 className="mt-4 font-heading text-2xl font-semibold">{children}</h2>,
  h3: ({ children }) => <h3 className="mt-2 font-heading text-lg font-semibold">{children}</h3>,
};

/** A long text written in Markdown. HTML in it is shown as text. */
export function Prose({ text }: { text: string }) {
  return <div className="flex max-w-prose flex-col gap-4 text-base leading-relaxed text-foreground"><Markdown remarkPlugins={PLUGINS} components={OWN}>{text}</Markdown></div>;
}
