import { useLocale } from "@/lib/locale";
import type { Sync } from "@/lib/server-records";
import { Alert } from "@/ui/alert/alert";
import { Button } from "@/ui/button/button";
import { Spinner } from "@/ui/spinner/spinner";

export interface SyncNoticeProps extends Sync {
  /** Also closes what was open with the values that were refused. */
  onDiscard?: () => void;
}

/** Changes show before the server confirms them. This says when one is taking long, and when one was refused. */
export function SyncNotice({ saving, failed, again, discard, onDiscard }: SyncNoticeProps) {
  const { t, formatNumber } = useLocale();
  return (
    <>
      {failed && (
        <Alert
          tone="danger"
          title={t("notSaved", { n: formatNumber(failed.count) })}
          action={
            <div className="flex flex-wrap justify-end gap-2">
              <Button size="sm" tone="quiet" onClick={() => { discard(); onDiscard?.(); }}>{t("discard")}</Button>
              <Button size="sm" onClick={again}>{t("retry")}</Button>
            </div>
          }
        >
          {failed.message}
        </Alert>
      )}
      {/* Most changes end before anybody could read it. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center">
        {saving && <span className="panel rounded-full px-3 py-1.5 transition-opacity delay-1000 starting:opacity-0"><Spinner size="small" label={t("saving")} /></span>}
      </div>
    </>
  );
}
