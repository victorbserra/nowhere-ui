import { DownloadSimple } from "@phosphor-icons/react";
import { downloadCsv } from "@/lib/csv";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { allRows, type TableFeature } from "@/ui/table/table";

/** Downloads what the reader sees: same search, same order, all pages. */
export const exportCsv: TableFeature = {
  id: "export",
  Toolbar: function ExportToolbar({ table, columns, label }) {
    const { t, locale } = useLocale();
    return (
      <Button className="ms-auto" onClick={() => downloadCsv(label, columns.map((column) => column.label), allRows(table).map((row) => columns.map((column) => row.original[column.id])), locale)}>
        <DownloadSimple aria-hidden /> {t("export")}
      </Button>
    );
  },
};
