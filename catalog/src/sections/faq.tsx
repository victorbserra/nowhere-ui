import { Section, type SectionFrame } from "@/layouts/section";
import { Accordion } from "@/ui/accordion/accordion";

/** Questions people ask before they decide. */
export function Faq({ items, ...frame }: SectionFrame & { items: { question: string; answer: string }[] }) {
  return <Section width="normal" {...frame}><Accordion items={items.map(({ question, answer }) => ({ title: question, text: answer }))} /></Section>;
}
