/** Where this page is. The last item is the page itself. */
export function Breadcrumb({ label, items }: { label: string; items: { text: string; href?: string }[] }) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {items.map(({ text, href }, index) => (
          <li key={text} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden>/</span>}
            {href && index < items.length - 1 ? <a href={href} className="underline-offset-4 hover:text-foreground hover:underline">{text}</a> : <span aria-current={index === items.length - 1 ? "page" : undefined} className="text-foreground">{text}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
