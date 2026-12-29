import { Metric, type MetricProps } from "@/ui/metric/metric";
import { Skeleton } from "@/ui/skeleton/skeleton";

export function MetricRow({ metrics, loading }: { metrics: MetricProps[]; loading?: boolean }) {
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
      {metrics.map((metric) => (loading ? <Skeleton key={metric.label} className="h-28" /> : <Metric key={metric.label} {...metric} />))}
    </dl>
  );
}
