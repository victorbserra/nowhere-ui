import { useLocale, type NumberFormat } from "@/lib/locale";
import { allRows, isNumeric, type TableFeature } from "@/ui/table/table";

/** A last line with the totals of what the search shows, on all pages. */
export const summary: TableFeature = {
  id: "summary",
  Foot: function SummaryFoot({ table, columns, before }) {
    const { t, formatNumber } = useLocale();
    const rows = allRows(table);
    return (
      <tr>
        {before > 0 && <td colSpan={before} />}
        {table.getHeaderGroups()[0].headers.map(({ column: { id } }, index) => {
          const column = columns.find((one) => one.id === id)!;
          const kind = column.total ?? (!isNumeric(column) ? "none" : column.format === "percent" ? "average" : "sum");
          if (kind === "none") return <td key={id} className="px-3 py-row">{index === 0 && t("total")}</td>;
          const values = rows.map((row) => row.original[id]).filter((value) => value !== null && value !== undefined && value !== "").map(Number).filter(Number.isFinite);
          const sum = values.reduce((total, value) => total + value, 0);
          return <td key={id} className="px-3 py-row text-end tabular-nums">{!values.length ? "–" : <>{kind === "average" && <span className="font-normal text-muted-foreground">{t("average")} </span>}{formatNumber(kind === "average" ? sum / values.length : sum, column.format as NumberFormat)}</>}</td>;
        })}
      </tr>
    );
  },
};
