import { CheckIcon, MinusIcon } from "@phosphor-icons/react";
import { useLocale } from "@/lib/locale";
import { Section, type SectionFrame } from "@/layouts/section";

/** Options against each other. A value is a text, or true and false. */
export function Comparison({ columns, rows, title, ...frame }: SectionFrame & { columns: string[]; rows: { name: string; values: (string | boolean)[] }[] }) {
  const { t } = useLocale();
  return (
    <Section title={title} {...frame}>
      <div role="region" aria-label={title ?? columns.join(", ")} tabIndex={0} className="relative overflow-x-auto">
        <table className="w-full min-w-lg border-collapse text-foreground">
          <thead><tr className="border-b border-border"><td />{columns.map((column) => <th key={column} scope="col" className="px-4 py-3 text-start font-semibold">{column}</th>)}</tr></thead>
          <tbody>
            {rows.map(({ name, values }) => (
              <tr key={name} className="border-b border-border">
                <th scope="row" className="py-3 pe-4 text-start font-normal text-muted-foreground">{name}</th>
                {values.map((value, index) => <td key={index} className="px-4 py-3">{typeof value === "string" ? value : <>{value ? <CheckIcon aria-hidden weight="bold" className="size-5 text-success" /> : <MinusIcon aria-hidden className="size-5 text-muted-foreground" />}<span className="sr-only">{t(value ? "yes" : "no")}</span></>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
