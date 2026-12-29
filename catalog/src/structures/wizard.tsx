import type { ReactNode } from "react";
import { useLocale } from "@/lib/locale";
import { Skeleton } from "@/ui/skeleton/skeleton";

export interface WizardProps {
  header?: ReactNode;
  /** Problems with the data. */
  notice?: ReactNode;
  loading?: boolean;
  /** One block that shows its own steps, one at a time. */
  task?: ReactNode;
}

/** For a longer task with an order. */
export function Wizard({ header, notice, loading, task }: WizardProps) {
  const { t } = useLocale();
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      {header}
      {notice}
      {loading ? <div role="status" aria-label={t("loading")}><Skeleton className="h-64" /></div> : task && <div className="rounded-lg panel p-4 md:p-6">{task}</div>}
    </div>
  );
}
