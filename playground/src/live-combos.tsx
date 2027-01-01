import { useEffect, useRef, useState } from "react";
import { mountCombo } from "../../composer/widget.mjs";
import { portableApplication } from "../../composer/portable-app.mjs";
import { screenTargets } from "../../composer/screen.mjs";
import { liveIds } from "../../composer/live.mjs";
import { useWords } from "./i18n";
import { download } from "./project";

export default function LiveCombos() {
  const { language, t } = useWords();
  const [target, format] = useState("react");
  const [open, show] = useState(false);
  const [room, setRoom] = useState("");
  const [reset, clear] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const session = useRef<ReturnType<typeof mountCombo> | null>(null);
  const previous = useRef<ReturnType<typeof mountCombo>["store"] | null>(null);
  useEffect(() => {
    if (!open || !root.current) return;
    const saved = previous.current?.getSnapshot();
    const view = mountCombo(
      root.current,
      { id: saved?.id ?? "simulator", state: saved?.state, language },
      { room },
    );
    session.current = view;
    previous.current = view.store;
    return () => {
      view.destroy();
      session.current = null;
    };
  }, [open, language, room, reset]);
  const btn = "min-h-11 rounded border border-border bg-card px-3";
  return (
    <details
      onToggle={(e) => show(e.currentTarget.open)}
      className="min-w-0 border-b border-border py-2"
    >
      <summary className="cursor-pointer py-2 font-semibold">
        {t("Interactive combos")} · {liveIds.length}
      </summary>
      <div className="grid min-w-0 gap-3 py-3">
        <div ref={root} />
        <label className="flex gap-2">
          <input
            type="checkbox"
            checked={!!room}
            onChange={(e) => setRoom(e.target.checked ? "playground" : "")}
          />
          {t("Sync the board between tabs on this device")}
        </label>
        <button
          type="button"
          className={btn}
          onClick={() => {
            previous.current = null;
            clear((n) => n + 1);
          }}
        >
          {t("Reset combo")}
        </button>
        <select
          aria-label={t("Export format")}
          className={btn}
          value={target}
          onChange={(e) => format(e.target.value)}
        >
          {[...screenTargets, "android", "ios"].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <button
          type="button"
          className={btn}
          onClick={() => {
            const result = session.current?.store.getSnapshot();
            if (result) download(portableApplication(target, result.app).files);
          }}
        >
          {t("Download project")}
        </button>
        <small>
          {t(
            "Local interactions included. Mobile apps use an embedded web view.",
          )}
        </small>
      </div>
    </details>
  );
}
