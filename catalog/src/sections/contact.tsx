import { ChatCircleIcon, ClockIcon, EnvelopeIcon, MapPinIcon, PhoneIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Section, type SectionFrame } from "@/layouts/section";

export interface ContactProps extends SectionFrame {
  email?: string;
  phone?: string;
  /** Number with the country, only digits. */
  whatsapp?: string;
  address?: string;
  hours?: string;
  /** Beside the details, usually a send-form. */
  children?: ReactNode;
}

/** Every way to reach you. */
export function Contact({ email, phone, whatsapp, address, hours, children, ...frame }: ContactProps) {
  const ways = [
    { icon: EnvelopeIcon, text: email, href: `mailto:${email}` },
    { icon: PhoneIcon, text: phone, href: `tel:${phone?.replace(/[^+\d]/g, "")}` },
    { icon: ChatCircleIcon, text: whatsapp && "WhatsApp", href: `https://wa.me/${whatsapp}` },
    { icon: MapPinIcon, text: address },
    { icon: ClockIcon, text: hours },
  ].filter(({ text }) => text);
  return (
    <Section {...frame}>
      <div className={cn("grid gap-10", children && "@3xl:grid-cols-[2fr_3fr]")}>
        <ul className="flex flex-col gap-5">
          {ways.map(({ icon: Mark, text, href }) => <li key={text} className="flex items-start gap-3 text-foreground"><Mark aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />{href ? <a href={href} className="underline-offset-4 hover:underline">{text}</a> : <span className="whitespace-pre-line">{text}</span>}</li>)}
        </ul>
        {children && <div className="min-w-0 rounded-lg panel p-6">{children}</div>}
      </div>
    </Section>
  );
}
