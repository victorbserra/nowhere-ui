import { CaretRightIcon } from "@phosphor-icons/react";

export interface TreeItem {
  title: string;
  href?: string;
  items?: TreeItem[];
}

/** Things inside other things. Branches open with a click or with Enter. */
export function Tree({ items }: { items: TreeItem[] }) {
  return (
    <ul className="space-y-0.5 text-sm text-foreground">
      {items.map((item) => (
        <li key={item.title}>
          {item.items?.length ? (
            <details open className="group/branch [&:not([open])>summary>svg]:rotate-0">
              <summary className="flex min-h-8 list-none items-center gap-1.5 rounded-md px-1.5 hover:bg-subtle [&::-webkit-details-marker]:hidden"><CaretRightIcon aria-hidden className="size-3.5 rotate-90 text-muted-foreground transition-transform" />{item.title}</summary>
              <div className="ms-3 border-s border-border ps-2"><Tree items={item.items} /></div>
            </details>
          ) : item.href ? <a href={item.href} className="flex min-h-8 items-center rounded-md ps-6.5 pe-2 hover:bg-subtle">{item.title}</a> : <span className="flex min-h-8 items-center ps-6.5">{item.title}</span>}
        </li>
      ))}
    </ul>
  );
}
