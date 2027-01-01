import { expect, test } from "vitest";
import { createCombo, runCombo, liveIds } from "../composer/live.mjs";
import { portableApplication } from "../composer/portable-app.mjs";

test.each([...liveIds])(
  "%s handles every initial command and projects to eight targets",
  (id) => {
    for (const language of ["pt", "en", "es", "it"]) {
      const input = { id, language };
      const { state, screen, app } = runCombo(input);
      const actions = screen.blocks.filter((b) => b.type === "button");
      expect(actions.length).toBeGreaterThan(0);
      for (const b of actions) {
        if (b.type !== "button") continue;
        const next = runCombo({
          ...input,
          state,
          action: b.id,
          fields: {
            x: "42",
            y: "36",
            answer: "10",
            sample: "9",
            reading: "5",
            label: "C",
            duration: "30",
            note: "N",
            "cell-0": "6",
          },
        });
        expect(next.screen.language).toBe(language);
      }
      for (const target of [
        "html",
        "react",
        "next",
        "react-native",
        "vue",
        "nuxt",
        "android",
        "ios",
      ]) {
        const result = portableApplication(target, app);
        expect(result.manifest.screens[0].id).toBe(id);
        expect(Object.keys(result.files).length).toBeGreaterThan(0);
      }
    }
  },
);
test("share inputs across scenarios and isolate consumers", () => {
  expect(liveIds).toHaveLength(26);
  const a = createCombo({
    id: "simulator",
    state: { rows: [{ label: "Hours", value: 3 }] },
  });
  let changes = 0;
  const stop = a.subscribe(() => changes++);
  a.dispatch("factor-up");
  a.switchTo("lab");
  expect(a.dispatch("capture").state.history).toEqual([9]);
  stop();
  expect(changes).toBe(3);
  expect(a.switchTo("replay").state.history).toEqual([9]);
  expect(createCombo({ id: "replay" }).getSnapshot().state.history).toEqual([]);
  expect(() => a.dispatch("solve")).toThrow();
  expect(() => runCombo({ id: "game", state: { step: 7 } })).toThrow();
});
test("solve, reorder without breaking links, score and replay", () => {
  const a = createCombo({ id: "optimizer" });
  expect(a.dispatch("solve").state.selected).toEqual([1]);
  a.switchTo("flow");
  a.dispatch("link-1");
  a.switchTo("builder");
  expect(a.dispatch("up-1").state.links).toEqual([[1, 0]]);
  a.switchTo("game");
  expect(a.dispatch("check", { answer: "10" }).state.score).toBe(1);
  a.switchTo("replay");
  a.dispatch("capture", { sample: "1" });
  a.dispatch("capture", { sample: "2" });
  expect(a.dispatch("prev").state.cursor).toBe(0);
});

test("a trusted A2UI card exposes only registered combo slots", async () => {
  const { bindParts } = await import("../composer/a2ui.mjs");
  const { comboSlots } = await import("../composer/live.mjs");
  const tool = createCombo({ id: "simulator" });
  const [card] = bindParts(
    (_, render) => render,
    comboSlots({ estimate: tool }, (store) => store.getSnapshot().state.factor),
  );
  expect(card({ props: { slot: "estimate" } })).toBe(2);
  tool.dispatch("factor-up");
  expect(card({ props: { slot: "estimate" } })).toBe(3);
  expect(() => card({ props: { slot: "missing" } })).toThrow();
});

test("interactive exports include a local runtime and reject inconsistent data",()=>{
 const {app}=runCombo({id:"surface",state:{rows:[{label:"</script><script>alert(1)</script>",value:3}]}});
 const out=portableApplication("html",app).files["index.html"];
 expect(out).toContain("NowhereLive.mountCombo");
 expect(out).not.toContain("</script><script>alert(1)");
 expect(portableApplication("vue",app).files["App.vue"]).toContain("attach(root.value)");
 expect(portableApplication("next",app).files["App.jsx"]).toContain("attach(root.current)");
 const broken=structuredClone(app);broken.pages[0].screen.title="Mismatch";
 expect(()=>portableApplication("html",broken)).toThrow();
 const next=runCombo({id:"surface",action:"position",fields:{x:"23",y:"16",z:"40"}});
 expect(next.state.rows[0]).toMatchObject({x:23,y:16,z:40});
});
