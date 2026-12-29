import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Select } from "@/ui/select/select";

export interface PaginationProps {
  /** Starts at 1. */
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  pageSizes?: number[];
  /** Shows the page size control. */
  onPageSizeChange?: (size: number) => void;
}

export function Pagination({ page, pages, onPageChange, pageSize, pageSizes = [10, 25, 50], onPageSizeChange }: PaginationProps) {
  const { t } = useLocale();
  return (
    <nav aria-label={t("page", { page, pages })} className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 text-sm text-muted-foreground">
      {onPageSizeChange && pageSize && (
        <span className="flex items-center gap-2">
          <span aria-hidden>{t("rowsPerPage")}</span>
          <Select aria-label={t("rowsPerPage")} value={String(pageSize)} onValueChange={(value) => onPageSizeChange(Number(value))} options={[...new Set([...pageSizes, pageSize])].sort((a, b) => a - b).map((size) => ({ value: String(size), label: String(size) }))} />
        </span>
      )}
      <span aria-live="polite">{t("page", { page, pages })}</span>
      <span className="flex gap-1">
        <Button size="icon" aria-label={t("previous")} disabled={page <= 1} onClick={() => onPageChange(page - 1)}><CaretLeft aria-hidden className="rtl:rotate-180" /></Button>
        <Button size="icon" aria-label={t("next")} disabled={page >= pages} onClick={() => onPageChange(page + 1)}><CaretRight aria-hidden className="rtl:rotate-180" /></Button>
      </span>
    </nav>
  );
}
