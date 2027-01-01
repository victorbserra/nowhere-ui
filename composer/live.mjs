import { z } from "zod";
import { screenSpec } from "./screen.mjs";

const names = {
  simulator: "Simulator|Simulador|Simulatore|Simulador",
  comparator: "Scenario comparison|Comparador|Confronto|Comparador",
  builder:
    "Visual builder|Construtor visual|Costruttore visivo|Constructor visual",
  decision:
    "Decision tree|Árvore de decisões|Albero decisionale|Árbol de decisiones",
  timeline: "Timeline|Linha do tempo|Cronologia|Cronología",
  lab: "Hypothesis lab|Laboratório|Laboratorio|Laboratorio",
  game: "Game engine|Motor de jogos|Motore di gioco|Motor de juegos",
  surface: "Free surface|Superfície livre|Superficie libera|Superficie libre",
  explorer:
    "Data explorer|Explorador de dados|Esplora dati|Explorador de datos",
  spreadsheet:
    "Spreadsheet|Planilha inteligente|Foglio di calcolo|Hoja de cálculo",
  flow: "Flow builder|Construtor de fluxos|Flussi|Constructor de flujos",
  rules: "Rule editor|Editor de regras|Editor di regole|Editor de reglas",
  configurator: "Configurator|Configurador|Configuratore|Configurador",
  optimizer: "Optimizer|Otimizador|Ottimizzatore|Optimizador",
  tutor:
    "Interactive tutor|Tutor interativo|Tutor interattivo|Tutor interactivo",
  quiz: "Adaptive quiz|Questionário adaptativo|Quiz adattivo|Cuestionario adaptativo",
  board:
    "Shared board|Quadro colaborativo|Bacheca condivisa|Tablero colaborativo",
  map: "Interactive map|Mapa interativo|Mappa interattiva|Mapa interactivo",
  document:
    "Document editor|Editor de documentos|Editor di documenti|Editor de documentos",
  report:
    "Dynamic report|Relatório dinâmico|Rapporto dinamico|Informe dinámico",
  replay:
    "Scenario replay|Reprodutor de cenários|Riproduzione scenari|Reproductor de escenarios",
  investigation:
    "Investigation desk|Mesa de investigação|Indagine|Investigación",
  media:
    "Media studio|Estúdio multimídia|Studio multimediale|Estudio multimedia",
  operations:
    "Operations panel|Painel operacional|Pannello operativo|Panel operativo",
  strategy:
    "Strategy builder|Construtor de estratégias|Strategie|Constructor de estrategias",
  training:
    "Training environment|Ambiente de treinamento|Allenamento|Entrenamiento",
};
export const liveIds = Object.freeze(Object.keys(names));
export const liveCards = liveIds.map((id) => ({
  id,
  title: names[id].split("|")[0],
  words: [id, ...names[id].split("|")],
  situation:
    "Interactive " +
    names[id].split("|")[0] +
    ". Use run_combo to get actions and a portable screen.",
  varies: [],
  avoid: [],
}));
const languages = ["en", "pt", "it", "es"];
const number = z.number().finite().min(0).max(1000000);
const label = z.string().trim().min(1).max(60);
const row = z.strictObject({
  label,
  value: number,
  x: z.number().int().min(0).max(100).default(50),
  y: z.number().int().min(0).max(100).default(50),
  z: z.number().int().min(0).max(100).default(50),
});
const index = z.number().int().min(0).max(7);
const stateSchema = z
  .strictObject({
    rows: z
      .array(row)
      .min(1)
      .max(8)
      .default([
        { label: "A", value: 10, x: 25, y: 30, z: 25 },
        { label: "B", value: 20, x: 75, y: 65, z: 75 },
      ]),
    factor: number.default(2),
    limit: number.default(25),
    period: z.number().int().min(0).max(100).default(1),
    history: z.array(z.number().min(0).max(8e12)).max(20).default([]),
    cursor: z.number().int().min(0).max(19).default(0),
    selected: z.array(index).max(8).default([]),
    links: z
      .array(z.tuple([index, index]))
      .max(12)
      .default([]),
    score: number.default(0),
    level: z.number().int().min(1).max(100).default(1),
    note: z.string().max(360).default(""),
    step: z.number().int().min(0).max(7).default(0),
    reverse: z.boolean().default(false),
    feedback: z.enum(["", "ok", "retry"]).default(""),
  })
  .refine(
    (s) =>
      s.step < s.rows.length &&
      s.cursor < Math.max(1, s.history.length) &&
      new Set(s.selected).size === s.selected.length &&
      [...s.selected, ...s.links.flat()].every((i) => i < s.rows.length),
    "Check row and history indices",
  );
export const liveInput = {
  id: z.enum(liveIds),
  language: z.enum(languages).default("en"),
  state: stateSchema.optional(),
  action: z.string().max(48).optional(),
  fields: z.record(z.string().max(48), z.string().max(360)).optional(),
};
const request = z.strictObject(liveInput);
export function liveTitle(id, lang = "en") {
  return (
    z.enum(liveIds).parse(id) &&
    names[id].split("|")[languages.indexOf(z.enum(languages).parse(lang))]
  );
}
export function runCombo(input) {
  const {
    id,
    language,
    state: s = stateSchema.parse({}),
    action,
    fields = {},
  } = request.parse(input);
  const t = (str) => str.split("|")[languages.indexOf(language)];
  const blocks = [],
    actions = new Map();
  const text = (value) => blocks.push({ type: "text", text: String(value) });
  const button = (id, label, fn) => {
    actions.set(id, fn);
    blocks.push({ type: "button", id, label });
  };
  const field = (id, label) => blocks.push({ type: "input", id, label });
  const table = (columns, rows) =>
    blocks.push({
      type: "table",
      label: liveTitle(id, language),
      columns,
      rows,
    });
  const save = t("Save|Salvar|Salva|Guardar"),
    add = t("Add|Adicionar|Aggiungi|Añadir"),
    value = t("Value|Valor|Valore|Valor");
  const read = (key) => {
    if (!fields[key]?.trim())
      throw Error(
        t(
          "Enter a value|Informe um valor|Inserisci un valore|Introduce un valor",
        ),
      );
    return (key === "answer" ? z.number().min(0).max(1e8) : number).parse(
      Number(fields[key]),
    );
  };
  const rows = s.rows,
    values = rows.map((r) => r.value),
    sum = values.reduce((a, b) => a + b, 0);
  const total = Math.min(8e12, sum * s.factor);
  const current = rows[s.step];
  const record = (n) => {
    s.history = [...s.history, n].slice(-20);
    s.cursor = s.history.length - 1;
  };
  const controls = (key, title) => {
    text(title + " · " + s[key]);
    button(key + "-down", "− " + title, () => {
      s[key] = Math.max(0, s[key] - 1);
    });
    button(key + "-up", "+ " + title, () => {
      s[key] = Math.min(key === "period" ? 100 : 1000000, s[key] + 1);
    });
  };
  const choose = () =>
    rows.forEach((r, i) =>
      button("select-" + i, (s.step === i ? "✓ " : "") + r.label, () => {
        s.step = i;
      }),
    );
  const chart = (items) => {
    if (items.length) blocks.push({ type: "bar-chart", label: value, items });
  };
  const threshold = t("Threshold|Limite|Soglia|Umbral");
  const note = () => {
    if (s.note) text(s.note);
    field("note", t("Notes|Notas|Note|Notas"));
    button("save", save, () => {
      s.note = fields.note ?? "";
    });
  };
  const order = () => {
    rows.forEach((r, i) => {
      if (i)
        button("up-" + i, "↑ " + r.label, () => {
          const swap = (k) => (k === i ? i - 1 : k === i - 1 ? i : k);
          [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]];
          s.selected = s.selected.map(swap);
          s.links = s.links.map((pair) => pair.map(swap));
          s.step = swap(s.step);
        });
    });
  };
  switch (id) {
    case "simulator":
    case "lab":
    case "comparator":
      controls("factor", t("Factor|Fator|Fattore|Factor"));
      actions.set("set-factor", () => {
        s.factor = read("factor");
      });
      text(sum + " × " + s.factor + " = " + total);
      if (id !== "simulator") {
        button("capture", save, () => record(total));
        if (s.history.length)
          table(
            ["#", value, "Δ"],
            s.history.map((n, i) => [i + 1, n, total - n]),
          );
        if (id === "lab")
          chart(s.history.map((n, i) => ({ label: String(i + 1), value: n })));
        else text("Δ " + (total - (s.history[0] ?? sum)));
      }
      break;
    case "builder":
    case "board":
    case "media": {
      let start = 0;
      table(
        ["#", value, id === "media" ? "s" : "✓"],
        rows.map((r, i) => [
          i + 1,
          r.label,
          id === "media"
            ? (start += r.value) - r.value + "–" + start
            : s.selected.includes(i)
              ? "✓"
              : "–",
        ]),
      );
      order();
      if (id === "board")
        rows.forEach((r, i) =>
          button("done-" + i, "✓ " + r.label, () => {
            s.selected = s.selected.includes(i)
              ? s.selected.filter((k) => k !== i)
              : [...s.selected, i];
          }),
        );
      if (rows.length < 8) {
        field("label", t("Name|Nome|Nome|Nombre"));
        if (id === "media") field("duration", "s");
        button("add", add, () =>
          rows.push({
            label: label.parse(fields.label),
            value: id === "media" ? read("duration") : 0,
            x: 50,
            y: 50,
          }),
        );
      }
      break;
    }
    case "decision":
    case "quiz":
      text(current.label + " ≥ " + s.limit + " ?");
      for (const yes of [true, false])
        button(
          yes ? "yes" : "no",
          yes ? t("Yes|Sim|Sì|Sí") : t("No|Não|No|No"),
          () => {
            const correct = yes === current.value >= s.limit;
            s.feedback = correct ? "ok" : "retry";
            s.step =
              (id === "quiz"
                ? correct
                  ? s.step + 1
                  : Math.max(0, s.step - 1)
                : 2 * s.step + (yes ? 1 : 2)) % rows.length;
          },
        );
      text(current.label + " = " + current.value);
      break;
    case "timeline":
      controls("period", "t");
      table(
        ["t", value],
        Array.from({ length: 6 }, (_, i) => [
          s.period + i,
          sum + (s.period + i) * s.factor,
        ]),
      );
      break;
    case "game":
    case "training":
    case "tutor": {
      const answer = Number((current.value * s.level).toFixed(6));
      text(
        "★ " + s.score + " · " + t("Level|Fase|Livello|Nivel") + " " + s.level,
      );
      text(current.value + " × " + s.level + " = ?");
      field("answer", value);
      button("check", t("Check|Verificar|Verifica|Verificar"), () => {
        const ok = read("answer") === answer;
        s.feedback = ok ? "ok" : "retry";
        if (ok) {
          s.score = Math.min(1000000, s.score + 1);
          s.level = Math.min(100, s.level + 1);
          s.step = (s.step + 1) % rows.length;
        }
        if (id === "training") record(ok ? 1 : 0);
      });
      if (id === "tutor" && s.feedback === "retry")
        text(
          current.value +
            " × " +
            (s.level - 1) +
            " + " +
            current.value +
            " = " +
            answer,
        );
      if (id === "training")
        text(
          "✓ " + s.history.filter(Boolean).length + " / " + s.history.length,
        );
      break;
    }
    case "surface":
    case "map":
      choose();
      text(current.label + " · X " + current.x + " · Y " + current.y);
      if (id === "surface") {
        field("x", "X");
        field("y", "Y");
        field("z", "Z");
        button("position", save, () => {
          if (fields.z?.trim())
            current.z = z.number().int().max(100).parse(read("z"));
          current.x = z.number().int().max(100).parse(read("x"));
          current.y = z.number().int().max(100).parse(read("y"));
        });
      }
      if (id === "surface")
        for (const [key, delta, arrow] of [
          ["x", -5, "←"],
          ["x", 5, "→"],
          ["y", -5, "↑"],
          ["y", 5, "↓"],
        ])
          button("move-" + key + (delta > 0 ? "plus" : "minus"), arrow, () => {
            current[key] = Math.max(0, Math.min(100, current[key] + delta));
          });
      else text(current.label + " · " + value + " " + current.value);
      table(
        ["#", "X", "Y"],
        rows.map((r) => [r.label, r.x, r.y]),
      );
      break;
    case "explorer":
    case "rules":
    case "strategy":
    case "operations": {
      controls("limit", threshold);
      const match = (r) => (s.reverse ? r.value < s.limit : r.value >= s.limit);
      button("invert", s.reverse ? "< → ≥" : "≥ → <", () => {
        s.reverse = !s.reverse;
      });
      const hits = rows.filter(match);
      text(
        (s.reverse ? "< " : "≥ ") +
          s.limit +
          " · " +
          hits.length +
          "/" +
          rows.length,
      );
      if (id === "explorer")
        chart(hits.map(({ label, value }) => ({ label, value })));
      else
        table(
          ["#", value, "✓"],
          rows.map((r) => [r.label, r.value, match(r) ? "✓" : "–"]),
        );
      if (id === "operations") {
        choose();
        field("reading", value);
        button("update", save, () => {
          current.value = read("reading");
        });
      }
      if (id === "strategy") {
        const n = hits.reduce((a, r) => a + r.value, 0);
        text("Σ " + n);
        button("test", save, () => record(n));
        if (s.history.length) text(s.history.join(" → "));
      }
      break;
    }
    case "spreadsheet":
      rows.forEach((r, i) => field("cell-" + i, r.label + " · " + r.value));
      button("save", save, () =>
        rows.forEach((r, i) => {
          if (fields["cell-" + i]?.trim()) r.value = read("cell-" + i);
        }),
      );
      text("Σ " + sum + " · Ø " + sum / rows.length);
      break;
    case "flow":
    case "investigation":
      choose();
      rows.forEach((r, i) => {
        if (i !== s.step)
          button("link-" + i, current.label + " → " + r.label, () => {
            const at = s.links.findIndex(([a, b]) => a === s.step && b === i);
            if (at >= 0) s.links.splice(at, 1);
            else if (s.links.length < 12) s.links.push([s.step, i]);
          });
      });
      if (s.links.length)
        table(
          ["A", "B"],
          s.links.map(([a, b]) => [rows[a].label, rows[b].label]),
        );
      if (id === "investigation") note();
      break;
    case "optimizer":
    case "configurator":
      if (id === "optimizer") {
        controls("limit", threshold);
        button("solve", t("Optimize|Otimizar|Ottimizza|Optimizar"), () => {
          let best = -1;
          for (let mask = 0; mask < 2 ** rows.length; mask++) {
            const set = values.map((_, i) => i).filter((i) => mask & (1 << i));
            const n = set.reduce((a, i) => a + values[i], 0);
            if (n <= s.limit && n > best) {
              best = n;
              s.selected = set;
            }
          }
        });
      }
      rows.forEach((r, i) =>
        button(
          "toggle-" + i,
          (s.selected.includes(i) ? "✓ " : "") + r.label + " · " + r.value,
          () => {
            s.selected = s.selected.includes(i)
              ? s.selected.filter((k) => k !== i)
              : [...s.selected, i];
          },
        ),
      );
      text("Σ " + s.selected.reduce((a, i) => a + values[i], 0));
      break;
    case "document":
    case "report":
      note();
      if (id === "report") {
        chart(rows.map(({ label, value }) => ({ label, value })));
        text("Σ " + sum);
      }
      break;
    case "replay":
      field("sample", value);
      button("capture", save, () => record(read("sample")));
      if (s.history.length) {
        text(
          s.cursor + 1 + "/" + s.history.length + " · " + s.history[s.cursor],
        );
        button("prev", "←", () => {
          s.cursor = Math.max(0, s.cursor - 1);
        });
        button("next", "→", () => {
          s.cursor = Math.min(s.history.length - 1, s.cursor + 1);
        });
      }
      break;
  }
  if (
    ["quiz", "decision", "game", "training", "tutor"].includes(id) &&
    s.feedback
  )
    text(
      s.feedback === "ok"
        ? "✓"
        : t("Try again|Tente novamente|Riprova|Inténtalo de nuevo"),
    );
  if (action !== undefined) {
    if (!actions.has(action)) throw Error("Unknown combo action");
    actions.get(action)();
    return runCombo({ id, language, state: s });
  }
  const screen = screenSpec.parse({
    version: 1,
    title: liveTitle(id, language),
    language,
    accent: "#1F6C9F",
    blocks,
  });
  return {
    id,
    state: s,
    screen,
    app: {
      version: 1,
      kind: "portable-app",
      combo: { id, language, state: s },
      name: screen.title,
      pages: [{ id, screen }],
    },
  };
}

/** One store per surface. No global state, network calls or evaluated model code. */
export function createCombo(input) {
  let current = runCombo(input);
  const listeners = new Set();
  function update(id, action, fields) {
    current = runCombo({
      id,
      language: current.screen.language,
      state: current.state,
      action,
      fields,
    });
    for (const fn of listeners) fn();
    return current;
  }
  return {
    getSnapshot: () => current,
    restore(state) {
      current = runCombo({
        id: current.id,
        language: current.screen.language,
        state,
      });
      for (const fn of listeners) fn();
      return current;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    dispatch: (action, fields) => update(current.id, action, fields),
    switchTo: (id) => update(id),
  };
}

// Give the wire only a slot name. The trusted host owns state, input and effects.
export function comboSlots(stores, render) {
  if (typeof render !== "function") throw Error("Provide a local renderer");
  return {
    card: Object.fromEntries(
      Object.entries(stores).map(([slot, store]) => {
        if (
          !/^[a-z][a-z0-9_-]{0,47}$/.test(slot) ||
          !liveIds.includes(store.getSnapshot().id)
        )
          throw Error("Invalid combo slot");
        return [slot, () => render(store, slot)];
      }),
    ),
  };
}
