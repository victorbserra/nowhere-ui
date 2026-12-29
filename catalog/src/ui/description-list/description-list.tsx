/** Names and values of one record. */
export function DescriptionList({ items }: { items: { name: string; value: string }[] }) {
  return <dl className="divide-y divide-border text-sm">{items.map(({ name, value }) => <div key={name} className="grid gap-1 py-row sm:grid-cols-[12rem_1fr] sm:gap-4"><dt className="text-muted-foreground">{name}</dt><dd className="text-foreground">{value}</dd></div>)}</dl>;
}
