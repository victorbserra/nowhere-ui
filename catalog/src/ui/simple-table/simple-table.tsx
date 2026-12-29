/** A small table that does not change. For records, use data-list. */
export function SimpleTable({ label, columns, rows }: { label: string; columns: string[]; rows: string[][] }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto rounded-lg panel">
      <table className="w-full border-collapse text-start text-sm text-foreground">
        <caption className="sr-only">{label}</caption>
        <thead><tr className="border-b border-border">{columns.map((column) => <th key={column} scope="col" className="px-4 py-row text-start font-medium">{column}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => <tr key={i} className="border-b border-border last:border-0">{row.map((cell, j) => (j === 0 ? <th key={j} scope="row" className="px-4 py-row text-start font-medium">{cell}</th> : <td key={j} className="px-4 py-row text-muted-foreground">{cell}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}
