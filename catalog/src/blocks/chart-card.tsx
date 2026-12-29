import { useLocale } from "@/lib/locale";
import { Card } from "@/ui/card/card";
import { Chart, type ChartProps } from "@/ui/chart/chart";
import { EmptyState } from "@/ui/empty-state/empty-state";
import { Skeleton } from "@/ui/skeleton/skeleton";

export interface ChartCardProps extends ChartProps {
  title: string;
  description?: string;
  loading?: boolean;
}

export function ChartCard({ title, description, loading, ...chart }: ChartCardProps) {
  const { t } = useLocale();
  return (
    <Card title={title} description={description}>
      {loading ? <Skeleton className="h-72" /> : chart.data.length === 0 ? <EmptyState title={t("noResults")} description={t("noResultsDescription")} /> : <Chart {...chart} />}
    </Card>
  );
}
