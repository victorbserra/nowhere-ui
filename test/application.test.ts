import { expect, test } from "vitest";
import { application, appTargets } from "../composer/application.mjs";
import { kit, kits, loadCatalog } from "../composer/catalog.mjs";

const catalog = loadCatalog();
const portable = {
  "kind": "portable-app",
  "version": 1,
  "name": "Orders",
  "pages": [
    {
      "id": "overview",
      "screen": {
        "version": 1,
        "title": "Overview",
        "language": "en",
        "accent": "#154b80",
        "blocks": [
          {
            "type": "menu",
            "label": "Menu",
            "items": [
              {
                "id": "overview",
                "label": "Overview"
              },
              {
                "id": "orders",
                "label": "Orders"
              }
            ]
          },
          {
            "type": "bar-chart",
            "label": "Orders by day",
            "items": [
              {
                "label": "Mon",
                "value": 12
              },
              {
                "label": "Tue",
                "value": 18
              },
              {
                "label": "Wed",
                "value": 9
              }
            ]
          },
          {
            "type": "table",
            "label": "Daily report",
            "columns": [
              "Day",
              "Orders"
            ],
            "rows": [
              [
                "Mon",
                12
              ],
              [
                "Tue",
                18
              ],
              [
                "Wed",
                9
              ]
            ]
          },
          {
            "type": "input",
            "label": "Name",
            "id": "name"
          },
          {
            "type": "disclosure",
            "label": "Details",
            "text": "Your app handles this request."
          },
          {
            "type": "button",
            "label": "Continue",
            "id": "continue"
          }
        ],
        "layout": "grid"
      }
    },
    {
      "id": "orders",
      "screen": {
        "version": 1,
        "title": "Orders",
        "language": "en",
        "accent": "#154b80",
        "blocks": [
          {
            "type": "button",
            "id": "overview",
            "label": "Return"
          },
          {
            "type": "text",
            "text": "How can we help?"
          },
          {
            "type": "input",
            "label": "Name",
            "id": "name"
          },
          {
            "type": "disclosure",
            "label": "Details",
            "text": "Your app handles this request."
          },
          {
            "type": "button",
            "label": "Continue",
            "id": "continue"
          }
        ]
      }
    }
  ]
};

test.each(appTargets.filter(t=>!["ios","android"].includes(t)))("exports the complete catalog and each kit for %s", target => {
  const {files,manifest} = application(target,kit("customers"),catalog,{full:true});
  expect(manifest.items).toHaveLength(154);
  if(target==="vue" || target==="nuxt"){
    expect(manifest.items.flatMap(i=>i.features)).toHaveLength(31);
    expect(manifest.items.every(item=>item.file.endsWith(".vue"))).toBe(true);
    expect(Object.keys(files).some(path=>/\.[jt]sx$/.test(path))).toBe(false);
    expect(files["package.json"]).not.toMatch(/react/i);
  } else {
  expect(files["src/lib/icons.ts"]).toContain("/dist/csr/");
  expect(files["src/ui/alert/alert.tsx"]).toContain("/dist/csr/X");
  expect(manifest.items.flatMap(i=>i.features)).toHaveLength(31);
  }
  for(const item of manifest.items) {
    expect(files[item.file]).toBeTruthy();
    for(const feature of item.features) expect(files[feature.file]).toBeTruthy();
  }
  for(const id of kits()){
    const app = application(target,kit(id),catalog);
    expect(app.manifest.screens.length).toBeGreaterThan(0);
    for(const screen of app.manifest.screens) expect(app.files[screen.file],screen.file).toBeTruthy();
    expect(JSON.parse(app.files["package.json"]).scripts.build).toBeTruthy();
    expect(JSON.parse(app.files["application.json"])).toEqual(app.manifest);
  }
});

test.each(appTargets)("exports portable navigation for %s", target=>{
  const {files,manifest}=application(target,portable,catalog);
  expect(manifest.screens.map(s=>s.id)).toEqual(["overview","orders"]);
  for(const screen of manifest.screens) expect(files[screen.file]).toBeTruthy();
  if (target==="android" || target==="ios") {
    const ios=target==="ios";
    expect(files[ios?"NowhereApp.xcodeproj/project.pbxproj":"app/build.gradle.kts"]).toBeTruthy();
    expect(files[manifest.screens[0].file]).toContain(ios?"SwiftUI":"androidx.compose");
    expect(()=>application(target,kit("customers"),catalog)).toThrow(/portable/);
    expect(application(target,portable.pages[0].screen,catalog).manifest.screens).toHaveLength(1);
  } else expect(files["actions.js"]).toBeTruthy();
  if(["vue","nuxt","html"].includes(target)) expect(files["package.json"]).not.toContain('"react"');
  expect(()=>application(target,{...portable,pages:[portable.pages[0],portable.pages[0]]},catalog)).toThrow(/unique/);
  expect(()=>application(target,portable,catalog,{full:true})).toThrow(/Portable/);
});
