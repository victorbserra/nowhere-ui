import { createCombo, liveIds, liveTitle } from "./live.mjs";

// This renderer owns only its mount point. Values provided by the host stay text.
export function mountCombo(root, input, options = {}) {
  const store = createCombo(input);
  const lang = store.getSnapshot().screen.language;
  const t = (s) => s.split("|")[["en", "pt", "it", "es"].indexOf(lang)];
  const node = (tag, content) => {
    const el = document.createElement(tag);
    if (content !== undefined) el.textContent = content;
    return el;
  };
  const skin = node(
    "style",
    `
 .nw-live{color-scheme:light dark;font:inherit;line-height:1.45;display:grid;gap:.7rem;min-width:0;overflow-wrap:anywhere}
 .nw-live *{box-sizing:border-box;max-width:100%}
 .nw-live :is(input,button,select){font:inherit;border:1px solid color-mix(in srgb,currentColor 30%,transparent);padding:.5rem;border-radius:.5rem;color:inherit;background:transparent;min-height:44px}
 .nw-live button{cursor:pointer}.nw-live :is(button:hover,button:focus-visible){background:color-mix(in srgb,currentColor 10%,transparent)}
 .nw-live option{color:CanvasText;background:Canvas}
 .nw-live :is(form,section){display:flex;flex-wrap:wrap;gap:.5rem;min-width:0}
 .nw-live :is(output,label,table,canvas,summary,video){width:100%}
 .nw-live label{display:grid;gap:.25rem}.nw-live td,.nw-live th{text-align:left;padding:.3rem;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}
 .nw-live canvas{border:1px solid;border-radius:.6rem;touch-action:none}
 .nw-live meter{width:100%}
 `,
  );
  const panel = node("div");
  panel.className = "nw-live";
  const select = node("select");
  select.ariaLabel = t("Tool|Ferramenta|Strumento|Herramienta");
  for (const id of liveIds) {
    const el = node("option", liveTitle(id, lang));
    el.value = id;
    select.append(el);
  }
  const form = node("form"),
    extra = node("section"),
    status = node("output");
  status.setAttribute("role", "status");
  panel.append(skin, select, form, extra, status);
  root.replaceChildren(panel);
  let dispose = () => {},
    drag = -1;
  const button = (label, fn) => {
    const b = node("button", label);
    b.type = "button";
    b.onclick = fn;
    return b;
  };
  const dispatch = (action, fields = {}) => {
    try {
      store.dispatch(action, fields);
      return true;
    } catch {
      status.textContent = t(
        "Check the values|Confira os valores|Controlla i valori|Comprueba los valores",
      );
      return false;
    }
  };
  function draw() {
    const { id, screen, state: s } = store.getSnapshot();
    const focus = form.contains(document.activeElement)
      ? document.activeElement.value
      : null;
    select.value = id;
    status.textContent = "";
    form.replaceChildren();
    for (const b of screen.blocks) {
      if (b.type === "button") {
        const btn = node("button", b.label);
        btn.type = "submit";
        btn.value = b.id;
        form.append(btn);
      }
      if (b.type === "text") form.append(node("output", b.text));
      if (b.type === "input") {
        const l = node("label", b.label),
          input = node("input");
        input.name = b.id;
        input.maxLength = 360;
        if (b.id === "note") input.value = s.note;
        if (["x", "y", "z"].includes(b.id)) input.value = s.rows[s.step][b.id];
        l.append(input);
        form.append(l);
      }
      if (b.type === "bar-chart")
        for (const item of b.items) {
          const l = node("label", item.label + " · " + item.value),
            m = node("meter");
          m.max = Math.max(1, ...b.items.map((v) => v.value));
          m.value = item.value;
          l.append(m);
          form.append(l);
        }
      if (b.type === "table") {
        const table = node("table");
        table.ariaLabel = b.label;
        const head = table.createTHead().insertRow();
        for (const c of b.columns) head.append(node("th", c));
        const body = table.createTBody();
        b.rows.forEach((r, i) => {
          const row = body.insertRow();
          for (const c of r) row.append(node("td", c));
          if (["builder", "board", "media"].includes(id)) {
            row.draggable = true;
            row.ondragstart = () => {
              drag = i;
            };
            row.ondragend = () => {
              drag = -1;
            };
            row.ondragover = (e) => e.preventDefault();
            row.ondrop = (e) => {
              e.preventDefault();
              const from = drag;
              drag = -1;
              if (from < 0 || from >= s.rows.length) return;
              for (let k = from; k !== i; k += Math.sign(i - k))
                dispatch("up-" + (k > i ? k : k + 1));
            };
          }
        });
        form.append(table);
      }
    }
    if (focus)
      Array.from(form.querySelectorAll("button"))
        .find((b) => b.value === focus)
        ?.focus({ preventScroll: true });
    if (extra.dataset.id !== id) {
      dispose();
      extra.replaceChildren();
      extra.dataset.id = id;
      dispose = enhance(id) || (() => {});
    }
    extra.update?.();
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (e.submitter)
      dispatch(e.submitter.value, Object.fromEntries(new FormData(form)));
  };
  select.onchange = () => store.switchTo(select.value);
  const state = () => store.getSnapshot().state;
  function enhance(id) {
    extra.update = null;
    if (id === "simulator") {
      const slider = node("input");
      slider.type = "range";
      slider.min = "0";
      slider.step = "1";
      slider.ariaLabel = t("Factor|Fator|Fattore|Factor");
      slider.oninput = () => dispatch("set-factor", { factor: slider.value });
      extra.update = () => {
        slider.max = Math.max(100, state().factor);
        slider.value = state().factor;
      };
      extra.append(slider);
    }
    if (id === "game") {
      const clock = node("output");
      let end = 0,
        interval;
      const tick = () => {
        const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        clock.textContent = left + " s";
        if (!left) {
          clearInterval(interval);
          form.inert = true;
        }
      };
      extra.append(
        button(t("Start|Iniciar|Inizia|Iniciar") + " · 60 s", () => {
          clearInterval(interval);
          form.inert = false;
          end = Date.now() + 60000;
          interval = setInterval(tick, 250);
          tick();
        }),
        clock,
      );
      return () => {
        form.inert = false;
        clearInterval(interval);
      };
    }
    if (
      id === "board" &&
      options.room &&
      (options.connect || typeof BroadcastChannel !== "undefined")
    ) {
      const channel = options.connect
        ? options.connect(options.room)
        : new BroadcastChannel("nw-board:" + options.room);
      let receiving = false,
        version = [0, ""];
      const author = crypto.randomUUID();
      const stop = store.subscribe(() => {
        if (receiving || store.getSnapshot().id !== "board") return;
        version = [version[0] + 1, author];
        const { rows, selected } = state();
        channel.postMessage({ version, rows, selected });
      });
      channel.onmessage = ({ data }) => {
        const v = data?.version;
        if (
          !Array.isArray(v) ||
          !Number.isSafeInteger(v[0]) ||
          typeof v[1] !== "string"
        )
          return;
        if (v[0] < version[0] || (v[0] === version[0] && v[1] <= version[1]))
          return;
        receiving = true;
        try {
          if (!Array.isArray(data.rows) || !Array.isArray(data.selected))
            return;
          store.restore({
            ...state(),
            rows: data.rows,
            selected: data.selected,
            step: 0,
            links: [],
          });
          version = v;
        } catch {
        } finally {
          receiving = false;
        }
      };
      return () => {
        stop();
        channel.close();
      };
    }
    if (id === "media") return media();
    if (id === "surface" || id === "map") return scene(id);
  }
  function scene(id) {
    const canvas = node("canvas");
    canvas.width = 600;
    canvas.height = 360;
    canvas.ariaLabel = liveTitle(id, lang);
    const ctx = canvas.getContext("2d");
    let angle = 0,
      depth = false,
      frame = 0,
      points = [],
      running = false,
      last = 0;
    const paint = () => {
      ctx.clearRect(0, 0, 600, 360);
      ctx.strokeStyle = getComputedStyle(panel).color;
      ctx.globalAlpha = 0.16;
      for (let i = 0; i <= 10; i++) {
        ctx.beginPath();
        ctx.moveTo(30 + 54 * i, 30);
        ctx.lineTo(30 + 54 * i, 330);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(30, 30 + 30 * i);
        ctx.lineTo(570, 30 + 30 * i);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const projected = points.map((p, i) => {
        const dx = (p.x - 50) * 3,
          dz = (p.z - 50) * 3;
        const z = depth ? dx * Math.sin(angle) + dz * Math.cos(angle) : 0;
        const scale = 720 / (720 - z);
        return {
          p,
          i,
          z,
          x: depth
            ? 300 + (dx * Math.cos(angle) - dz * Math.sin(angle)) * scale
            : 30 + p.x * 5.4,
          y: depth ? 180 + (p.y - 50) * 2.1 * scale : 30 + p.y * 3,
          r: 13 * scale,
        };
      });
      for (const { p, i, x, y, r } of projected.sort((a, b) => a.z - b.z)) {
        const color = getComputedStyle(panel).color;
        ctx.fillStyle = color;
        if (depth) {
          const g = ctx.createRadialGradient(x - 5, y - 6, 1, x, y, r);
          g.addColorStop(0, "white");
          g.addColorStop(1, "#1769a0");
          ctx.fillStyle = g;
        }
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        if (i === state().step) {
          ctx.beginPath();
          ctx.arc(x, y, r + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = color;
        ctx.font = "18px system-ui";
        ctx.fillText(
          p.label.slice(0, 14),
          Math.max(4, Math.min(465, x - 8)),
          y > 310 ? y - 27 : y + 39,
        );
      }
    };
    extra.update = () => {
      points = state().rows.map((p, i) => ({
        ...p,
        vx: i % 2 ? -17 : 17,
        vy: 10 + i,
      }));
      paint();
    };
    const tick = (time) => {
      const dt = Math.min(0.04, (time - last) / 1000);
      last = time;
      for (const [i, p] of points.entries()) {
        for (const axis of ["x", "y"]) {
          p[axis] += p["v" + axis] * dt;
          if (p[axis] < 0 || p[axis] > 100) {
            p["v" + axis] *= -1;
            p[axis] = Math.max(0, Math.min(100, p[axis]));
          }
        }
        for (const q of points.slice(i + 1)) {
          const x = (p.x - q.x) * 5.4,
            y = (p.y - q.y) * 3;
          if (
            x * x + y * y < 26 * 26 &&
            x * (p.vx - q.vx) * 5.4 + y * (p.vy - q.vy) * 3 < 0
          ) {
            [p.vx, q.vx] = [q.vx, p.vx];
            [p.vy, q.vy] = [q.vy, p.vy];
          }
        }
      }
      paint();
      frame = requestAnimationFrame(tick);
    };
    canvas.onpointerdown = (e) => {
      if (depth) return;
      const rect = canvas.getBoundingClientRect(),
        x = Math.round(
          (((e.clientX - rect.left) / rect.width) * 600 - 30) / 5.4,
        ),
        y = Math.round((((e.clientY - rect.top) / rect.height) * 360 - 30) / 3);
      if (id === "surface")
        dispatch("position", {
          x: String(Math.min(100, Math.max(0, x))),
          y: String(Math.min(100, Math.max(0, y))),
        });
      else {
        const d = (p) => Math.hypot(5.4 * (p.x - x), 3 * (p.y - y));
        dispatch(
          "select-" +
            points.indexOf(points.reduce((a, b) => (d(a) < d(b) ? a : b))),
        );
      }
    };
    extra.append(canvas);
    const orbit = node("input");
    orbit.type = "range";
    orbit.hidden = true;
    orbit.max = 360;
    orbit.value = 0;
    orbit.ariaLabel = t("Rotate|Girar|Ruota|Girar");
    orbit.oninput = () => {
      angle = (Number(orbit.value) * Math.PI) / 180;
      paint();
    };
    extra.append(orbit);
    if (id === "surface")
      extra.append(
        button(t("Depth|Profundidade|Profondità|Profundidad"), () => {
          depth = !depth;
          orbit.hidden = !depth;
          paint();
        }),
        button("▶ / Ⅱ", () => {
          running = !running;
          if (running) {
            last = performance.now();
            frame = requestAnimationFrame(tick);
          } else {
            cancelAnimationFrame(frame);
            const snapshot = state();
            store.restore({
              ...snapshot,
              rows: points.map(({ x, y }, i) => ({
                ...snapshot.rows[i],
                x: Math.round(x),
                y: Math.round(y),
              })),
            });
          }
        }),
      );
    return () => cancelAnimationFrame(frame);
  }
  function media() {
    const picker = node("input");
    picker.type = "file";
    picker.accept = "video/*,audio/*";
    picker.ariaLabel = liveTitle("media", lang);
    const video = node("video");
    video.controls = true;
    video.playsInline = true;
    const start = node("input"),
      end = node("input");
    for (const input of [start, end]) {
      input.type = "number";
      input.min = "0";
      input.step = "0.1";
    }
    start.value = "0";
    let url,
      output,
      rec,
      stream,
      closed = false;
    const link = node(
      "a",
      t("Download clip|Baixar trecho|Scarica clip|Descargar clip"),
    );
    const stop = () => {
      if (rec?.state === "recording") rec.stop();
      video.pause();
    };
    picker.onchange = () => {
      stop();
      if (url) URL.revokeObjectURL(url);
      link.removeAttribute("href");
      if (picker.files[0])
        video.src = url = URL.createObjectURL(picker.files[0]);
    };
    video.onloadedmetadata = () => (end.value = String(video.duration));
    video.ontimeupdate = () => {
      if (video.currentTime >= Number(end.value)) stop();
    };
    video.onended = stop;
    async function play(record) {
      try {
        if (
          rec?.state === "recording" ||
          !(
            Number(start.value) >= 0 &&
            Number(end.value) > Number(start.value) &&
            Number(end.value) <= video.duration
          )
        )
          throw Error();
        video.currentTime = Number(start.value);
        if (record) {
          const chunks = [];
          stream = video.captureStream();
          const recorder = (rec = new MediaRecorder(stream));
          recorder.ondataavailable = (e) => chunks.push(e.data);
          recorder.onstop = () => {
            recorder.stream.getTracks().forEach((tr) => tr.stop());
            if (closed) return;
            if (output) URL.revokeObjectURL(output);
            link.href = output = URL.createObjectURL(
              new Blob(chunks, { type: recorder.mimeType }),
            );
            link.download =
              "clip." + (recorder.mimeType.includes("mp4") ? "mp4" : "webm");
          };
          recorder.start();
        }
        await video.play();
      } catch {
        stop();
        status.textContent = t(
          "Check timing and format|Confira tempos e formato|Controlla tempi e formato|Comprueba tiempos y formato",
        );
      }
    }
    const a = node("label", t("Start (s)|Início (s)|Inizio (s)|Inicio (s)")),
      b = node("label", t("End (s)|Fim (s)|Fine (s)|Fin (s)"));
    a.append(start);
    b.append(end);
    extra.append(
      picker,
      video,
      a,
      b,
      button("▶", () => play(false)),
      button("■", stop),
    );
    if (video.captureStream && globalThis.MediaRecorder)
      extra.append(
        button(t("Record clip|Gravar trecho|Registra clip|Grabar clip"), () =>
          play(true),
        ),
        link,
      );
    return () => {
      closed = true;
      stop();
      stream?.getTracks().forEach((tr) => tr.stop());
      for (const v of [url, output]) if (v) URL.revokeObjectURL(v);
    };
  }
  draw();
  const off = store.subscribe(() => {
    draw();
    options.onChange?.(store.getSnapshot());
  });
  return {
    store,
    destroy() {
      off();
      dispose();
      root.replaceChildren();
    },
  };
}
