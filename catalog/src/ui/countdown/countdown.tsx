import { useEffect, useState } from "react";
import { useLocale } from "@/lib/locale";

const UNITS = [["days", 86_400], ["hours", 3_600], ["minutes", 60], ["seconds", 1]] as const;

/** Time left until something real: an event, the end of a sale. `date` is a day, in the time of the reader. */
export function Countdown({ date, label, done }: { date: string; label: string; done: string }) {
  const { t, formatDate } = useLocale();
  // The server does not know the time of the reader, so the numbers only come after the page opens.
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(`${date}T00:00:00`).getTime() - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [date]);
  if (left === 0) return <p className="text-lg font-medium text-foreground">{done}</p>;
  let rest = left ?? 0;
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}: <time dateTime={date} className="text-foreground">{formatDate(date)}</time></p>
      <div aria-hidden className="mt-3 flex gap-3">
        {UNITS.map(([name, size]) => { const amount = Math.floor(rest / size); rest %= size; return <div key={name} className="panel min-w-16 rounded-lg px-3 py-3 text-center"><span className="block font-heading text-3xl font-semibold tracking-tight text-foreground tabular-nums">{left === null ? "–" : String(amount).padStart(2, "0")}</span><span className="text-xs text-muted-foreground">{t(name)}</span></div>; })}
      </div>
    </div>
  );
}
