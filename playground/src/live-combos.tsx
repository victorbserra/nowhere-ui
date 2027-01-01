import { useState } from "react";
import {
  runCombo,
  liveIds,
  liveTitle,
  type ComboState,
} from "../../composer/live.mjs";
import { portableApplication } from "../../composer/portable-app.mjs";
import { screenTargets } from "../../composer/screen.mjs";
import { useWords } from "./i18n";
import { download } from "./project";

export default function LiveCombos() {
  const { language, t } = useWords();
  const [id, select] = useState("simulator");
  const [state, set] = useState<ComboState>();
  const [target, format] = useState("react");
  const [error, fail] = useState(false);
  const { state: s, screen, app } = runCombo({ id, state, language });
  const btn =
    "min-h-11 rounded border border-border bg-card px-3 hover:underline";
  function act(action: string, fields: Record<string, string> = {}) {
    try {
      set(runCombo({ id, language, state: s, action, fields }).state);
      fail(false);
      return true;
    } catch {
      fail(true);
      return false;
    }
  }
  return (
    <details className="min-w-0 border-b border-border py-2">
      <summary className="cursor-pointer py-2 font-semibold">
        {t("Interactive combos")} · {liveIds.length}
      </summary>
      <div className="grid min-w-0 gap-3 py-3">
        <select
          className={btn}
          aria-label={t("Interactive combos")}
          value={id}
          onChange={(e) => {
            select(e.target.value);
            fail(false);
          }}
        >
          {liveIds.map((key) => (
            <option key={key} value={key}>
              {liveTitle(key, language)}
            </option>
          ))}
        </select>
        <form
          key={id}
          className="flex min-w-0 flex-wrap gap-2 rounded-lg border border-border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const action = (
              e.nativeEvent as SubmitEvent
            ).submitter?.getAttribute("value");
            if (
              action &&
              act(
                action,
                Object.fromEntries(new FormData(form)) as Record<
                  string,
                  string
                >,
              )
            )
              form.reset();
          }}
        >
          {(id === "surface" || id === "map") && (
            <div className="relative mx-4 my-3 h-40 w-full rounded border border-border">
              {s.rows.map((r, i) => (
                <button
                  type="submit"
                  key={i}
                  value={"select-" + i}
                  className={
                    btn +
                    " absolute max-w-16 -translate-x-1/2 -translate-y-1/2 truncate"
                  }
                  aria-pressed={i === s.step}
                  style={{
                    left: 10 + r.x * 0.8 + "%",
                    top: 15 + r.y * 0.7 + "%",
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
          {screen.blocks.map((b, j) => {
            if (b.type === "input")
              return (
                <label key={b.id} className="grid w-full gap-1">
                  {b.label}
                  <input
                    className={btn}
                    name={b.id}
                    defaultValue={b.id === "note" ? s.note : ""}
                  />
                </label>
              );
            if (b.type === "button")
              return (
                <button
                  key={b.id}
                  className={btn + " max-w-full break-words"}
                  type="submit"
                  value={b.id}
                >
                  {b.label}
                </button>
              );
            if (b.type === "text")
              return (
                <output key={j} className="w-full break-words font-medium">
                  {b.text}
                </output>
              );
            if (b.type === "bar-chart")
              return (
                <div key={j} className="grid w-full gap-1">
                  {b.items.map((r, i) => (
                    <label key={i} className="break-words">
                      {r.label} · {r.value}
                      <meter
                        className="block w-full"
                        max={Math.max(1, ...b.items.map((a) => a.value))}
                        value={r.value}
                      />
                    </label>
                  ))}
                </div>
              );
            if (b.type !== "table") return null;
            const movable = ["board", "builder", "media"].includes(id);
            return (
              <div key={j} className="w-full overflow-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr>
                      {b.columns.map((c, i) => (
                        <th key={i}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, i) => (
                      <tr
                        key={i}
                        draggable={movable}
                        className={movable ? "cursor-grab" : ""}
                        onDragStart={(e) =>
                          e.dataTransfer.setData(
                            "application/x-nowhere-row",
                            String(i),
                          )
                        }
                        onDragOver={(e) => {
                          if (movable) e.preventDefault();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const from = e.dataTransfer.getData(
                            "application/x-nowhere-row",
                          );
                          if (
                            !movable ||
                            !/^\d$/.test(from) ||
                            Number(from) >= s.rows.length
                          )
                            return;
                          let next = s;
                          for (
                            let k = Number(from);
                            k !== i;
                            k += Math.sign(i - k)
                          )
                            next = runCombo({
                              id,
                              state: next,
                              action: "up-" + (k > i ? k : k + 1),
                            }).state;
                          set(next);
                        }}
                      >
                        {r.map((v, k) => (
                          <td className="border-t border-border py-2" key={k}>
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
          {error && <p role="alert">{t("Check the values")}</p>}
        </form>
        <button
          className={btn}
          onClick={() => {
            set(undefined);
            fail(false);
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
          className={btn}
          onClick={() =>
            download({
              ...portableApplication(target, app).files,
              "combo.json": JSON.stringify({ id, language, state: s }, null, 2),
            })
          }
        >
          {t("Download project")}
        </button>
        <small>
          {t(
            "Exports include the screen and state. Connect actions in your app.",
          )}
        </small>
      </div>
    </details>
  );
}
