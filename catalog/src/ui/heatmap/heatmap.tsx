import { useLocale, type NumberFormat } from "@/lib/locale";

export interface HeatmapProps {
  label: string;
  columns: string[];
  rows: { name: string; values: number[] }[];
  format?: NumberFormat;
  /** Writes the number in each cell. */
  numbers?: boolean;
}

/** Where two things meet: day and hour, product and shop. The darker, the more. */
export function Heatmap({ label, columns, rows, format, numbers }: HeatmapProps) {
  const { formatNumber } = useLocale();
  const all = rows.flatMap(({ values }) => values);
  const [low, high] = [Math.min(...all), Math.max(...all)];
  return (
    <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-1 text-xs text-muted-foreground">
        <caption className="sr-only">{label}</caption>
        <thead><tr><td />{columns.map((column) => <th key={column} scope="col" className="px-1 pb-1 font-normal whitespace-nowrap">{column}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ name, values }) => (
            <tr key={name}>
              <th scope="row" className="pe-2 text-end font-normal whitespace-nowrap">{name}</th>
              {columns.map((column, i) => {
                const value = values[i];
                if (value === undefined) return <td key={column} className="h-9 min-w-9 rounded-sm border border-dashed border-border" />;
                const strength = high === low ? 0.5 : (value - low) / (high - low);
                return <td key={column} title={`${name}, ${column}: ${formatNumber(value, format)}`} className="h-9 min-w-9 rounded-sm text-center tabular-nums" style={{ backgroundColor: `color-mix(in oklab, var(--primary) ${Math.round(8 + strength * 92)}%, var(--card))`, color: strength > 0.55 ? "var(--primary-foreground)" : "var(--foreground)" }}><span className={numbers ? undefined : "sr-only"}>{formatNumber(value, format)}</span></td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
