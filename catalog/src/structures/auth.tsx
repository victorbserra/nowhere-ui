import type { ReactNode } from "react";

/** Stands outside the app frame: nothing but the brand and one form. */
export function Auth({ name, home, form, links = [] }: { name: string; /** Address of the site. The name leads there. */ home?: string; form?: ReactNode; /** The other ways in: make an account, recover the password. */ links?: { text: string; href: string }[] }) {
  return (
    <main tabIndex={-1} className="relative isolate grid min-h-dvh place-items-center p-4 outline-none">
      <div aria-hidden className="backdrop-glow absolute inset-0 -z-10" />
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center font-heading text-xl font-semibold tracking-tight text-foreground">{home ? <a href={home}>{name}</a> : name}</p>
        <div className="panel-high rounded-xl p-7">{form}</div>
        {links.length > 0 && <nav aria-label={name} className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">{links.map(({ text, href }) => <a key={href} href={href} className="text-muted-foreground underline underline-offset-4 hover:text-foreground">{text}</a>)}</nav>}
      </div>
    </main>
  );
}
