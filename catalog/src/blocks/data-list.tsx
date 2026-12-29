import { useLocale } from "@/lib/locale";
import { Alert } from "@/ui/alert/alert";
import { Button } from "@/ui/button/button";
import { Card } from "@/ui/card/card";
import { EmptyState } from "@/ui/empty-state/empty-state";
import { Skeleton } from "@/ui/skeleton/skeleton";
import { Table, type RowRecord, type TableProps } from "@/ui/table/table";

export interface DataListProps<T extends RowRecord> extends Omit<TableProps<T>, "empty"> {
  title: string;
  status?: "loading" | "error" | "ready";
  /** Detail of the failure. */
  message?: string;
  onRetry?: () => void;
  /** There is data, but the filters above hide all of it. */
  filtered?: boolean;
}

export function DataList<T extends RowRecord>({ title, status = "ready", message, onRetry, filtered, ...table }: DataListProps<T>) {
  const { t } = useLocale();
  const reason = filtered || table.rows.length > 0 ? "noResults" : "empty";
  return (
    <Card title={title}>
      {status === "loading" ? (
        <div role="status" aria-label={t("loading")}><Skeleton className="h-96" /></div>
      ) : status === "error" ? (
        <Alert tone="danger" title={t("errorTitle")} action={onRetry && <Button size="sm" onClick={onRetry}>{t("retry")}</Button>}>{message}</Alert>
      ) : (
        <Table {...table} empty={<EmptyState title={t(reason === "empty" ? "emptyTitle" : "noResults")} description={t(reason === "empty" ? "emptyDescription" : "noResultsDescription")} />} />
      )}
    </Card>
  );
}
