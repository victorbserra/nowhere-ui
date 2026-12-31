// @vitest-environment jsdom
import { expect, test } from "vitest";
import { renderScreen } from "../composer/screen.mjs";
import { portableApplication } from "../composer/portable-app.mjs";
import orders from "../examples/orders.json";

test("order actions include initial and edited values",()=>{
  const {code}=renderScreen("html",orders.pages[1].screen);
  const doc=new DOMParser().parseFromString(code,"text/html");
  const events:unknown[]=[];
  doc.addEventListener("nowhere-action",event=>events.push((event as CustomEvent).detail));
  // Execute only the generated handler of the checked-in fixture.
  new Function("document","CustomEvent",doc.querySelector("script")!.textContent!)(doc,CustomEvent);
  const submit=doc.querySelector<HTMLButtonElement>('button[data-action="continue"]')!;
  submit.click();
  doc.querySelector<HTMLInputElement>('[name="updates"]')!.click();
  doc.querySelector<HTMLTextAreaElement>('[name="notes"]')!.value="A\nB";
  submit.click();
  expect(events).toEqual([
    {id:"continue",values:{name:"",updates:"false",notes:""}},
    {id:"continue",values:{name:"",updates:"true",notes:"A\nB"}}
  ]);
});

test.each(["android","ios"])("native %s exposes editable actions and escapes interpolation",target=>{
  const fixture=structuredClone(orders);
  fixture.pages[1].screen.title='Cost ${amount} \\(amount) "Order"';
  const {files,manifest}=portableApplication(target,fixture);
  if(target==="android"){
    expect(files["app/build.gradle.kts"]).toContain("targetCompatibility = JavaVersion.VERSION_17");
    expect(files["app/build.gradle.kts"]).toContain("jvmToolchain(17)");
    expect(files["gradle.properties"]).toContain("-Xmx2048m");
  }
  const page=files[manifest.screens[1].file];
  if(target==="ios"){
    expect(page).not.toContain("$fields[");
    expect(page).toContain('fields["notes"] = $0');
    expect(page).toContain('fields["name"] = $0');
  }
  expect(page).toContain(target==="ios"?'\\\\(amount)':'\\${amount}');
  expect(page).toContain(target==="ios"?"Toggle(":"Switch(");
  expect(page).toContain(target==="ios"?"ProgressView(":"LinearProgressIndicator(");
  expect(page).toContain(target==="ios"?'select("continue", fields)':'select("continue", fields.toMap())');
  expect(Object.keys(files).some(p=>p.endsWith(target==="ios"?"Actions.swift":"Actions.kt"))).toBe(true);
});

test("options preserve selected radio values and checkbox state",()=>{
  const screen=orders.pages[2].screen;
  const doc=new DOMParser().parseFromString(renderScreen("html",screen).code,"text/html");
  const events:unknown[]=[];
  doc.addEventListener("nowhere-action",event=>events.push((event as CustomEvent).detail.values));
  new Function("document","CustomEvent",doc.querySelector("script")!.textContent!)(doc,CustomEvent);
  const click=(s:string)=>doc.querySelector<HTMLInputElement>(s)!.click();
  click('[data-action="confirm"]');
  click('[name="gift"]');
  click('[value="Delivery"]');
  click('[value="Pickup"]');
  click('[value="★★"]');
  doc.querySelector<HTMLInputElement>('[name="quantity"]')!.value="3";
  click('[data-action="confirm"]');
  expect(events).toEqual([{gift:"false",quantity:"",shipping:"",score:""},{gift:"true",quantity:"3",shipping:"Pickup",score:"★★"}]);
  expect(()=>renderScreen("html",{...screen,blocks:[{type:"rating",label:"Rate",id:"rating",options:["A","A"]}]})).toThrow();
});
