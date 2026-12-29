import { CheckCircle, Info, Warning, WarningCircle, X } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";

const tones = {
  info: { icon: Info, color: "[--tone:var(--primary)]" },
  success: { icon: CheckCircle, color: "[--tone:var(--success)]" },
  warning: { icon: Warning, color: "[--tone:var(--warning)]" },
  danger: { icon: WarningCircle, color: "[--tone:var(--danger)]" },
};
const looks = { soft: "border border-[color-mix(in_oklab,var(--tone)_30%,transparent)] bg-[color-mix(in_oklab,var(--tone)_9%,var(--card))]", plain: "panel" };

export interface AlertProps {
  tone?: keyof typeof tones;
  title: string;
  look?: keyof typeof looks;
  /** Lets the person close it. It comes back with the page. Never for a problem that still exists. */
  closable?: boolean;
  action?: ReactNode;
  children?: ReactNode;
}

export function Alert({ tone = "info", title, look = "soft", closable, action, children }: AlertProps) {
  const { t } = useLocale();
  const [closed, setClosed] = useState(false);
  const { icon: Icon, color } = tones[tone];
  if (closed) return null;
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex items-start gap-3 rounded-lg p-4 text-sm", color, looks[look])}>
      <Icon aria-hidden weight="fill" className="mt-0.5 size-5 shrink-0 text-(--tone)" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">{title}</p>
        {children && <div className="mt-1 text-muted-foreground">{children}</div>}
      </div>
      {action}
      {closable && <Button tone="quiet" size="icon" className="-my-1 -me-1 size-8" aria-label={t("close")} onClick={() => setClosed(true)}><X aria-hidden /></Button>}
    </div>
  );
}
