import { Children, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface DashboardProps {
  header?: ReactNode;
  filters?: ReactNode;
  /** Problems with the data, above the numbers they affect. */
  notice?: ReactNode;
  metrics?: ReactNode;
  charts?: ReactNode;
  table?: ReactNode;
}

/** For following results: filters first, then the numbers, the charts and the records. */
export function Dashboard({ header, filters, notice, metrics, charts, table }: DashboardProps) {
  return (
    <div className="flex flex-col gap-6">
      {header}
      {filters}
      {notice}
      {metrics}
      {charts && <div className={cn("grid gap-4", Children.count(charts) > 1 && "lg:grid-cols-2")}>{charts}</div>}
      {table}
    </div>
  );
}
