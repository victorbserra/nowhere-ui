import { useId, useState, type ReactNode } from "react";
import { Checkbox } from "@/ui/checkbox/checkbox";
import { Field } from "@/ui/field/field";
import { Input } from "@/ui/input/input";
import { Select } from "@/ui/select/select";
import { Button } from "@/ui/button/button";
import { addModule, addressOf, MODULES, modules, placeModule, type Place } from "../../composer/modules.mjs";
import { hrefOf } from "../../composer/page.mjs";
import { catalog, type Spec } from "./catalog";
import { useWords } from "./i18n";

const PLACES = ["en-US USD", "en-GB GBP", "pt-BR BRL", "it-IT EUR", "es-ES EUR", "es-MX MXN"];
function placeName(place: string, language: string) {
  const [locale, currency] = place.split(" ");
  try { return `${new Intl.DisplayNames(language, { type: "language" }).of(locale)}, ${currency}`; } catch { return place; }
}
const SECTIONS = { filters: "Filters", metrics: "Metrics", charts: "Charts", table: "Table" };

export function Group({ name, children }: { name: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3 border-t border-border pt-4 first:border-0 first:pt-0">
      <legend className="float-start mb-3 text-sm font-semibold">{name}</legend>
      {children}
    </fieldset>
  );
}

export function Toggle({ label, note, checked, disabled, onChange }: { label: string; note?: string; checked: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <Checkbox id={id} checked={checked} disabled={disabled} aria-describedby={note ? `${id}-note` : undefined} onCheckedChange={(on) => onChange(on === true)} />
      <div className="text-sm"><label htmlFor={id}>{label}</label>{note && <p id={`${id}-note`} className="text-xs text-muted-foreground">{note}</p>}</div>
    </div>
  );
}

export const WHERE: Record<Place, string> = { area: "A part of its own, with its own menu", site: "A page in the main menu", home: "A band of the home page" };
/** Where a module is: next to the pages about you, in a part of its own, or on the first page. */
export function PlaceField({ id, places, place, onChange }: { id: string; places: Place[]; place: Place; onChange: (place: Place) => void }) {
  const { t, name } = useWords();
  return <Field label={t("Where to put {name}", { name: name(id) })}>{(control) => <Select {...control} size="small" value={place} onValueChange={(value) => onChange(value as Place)} options={places.map((value) => ({ value, label: t(WHERE[value]) }))} />}</Field>;
}

const kindOf = (id: string) => ({ records: "list-detail", import: "wizard", dashboard: "dashboard" })[id];
/** `onShow` opens an address in the preview. */
function Modules({ spec, onChange, onShow }: { spec: Spec; onChange: (spec: Spec) => void; onShow: (address: string) => void }) {
  const { t, name } = useWords();
  const [problem, setProblem] = useState("");
  const site = spec.kind === "site";
  const data = Object.keys(spec.data ?? {});
  function add(id: string) {
    try {
      // With several data, the first one this kind of screen does not show yet.
      const free = data.find((one) => !Object.values(spec.screens ?? {}).some((screen) => screen.data === one && screen.structure === kindOf(id)));
      const { spec: next, screens } = addModule(spec, id, catalog, kindOf(id) && data.length > 1 ? { data: free ?? data[0] } : site && MODULES[id].places ? { place: "site" } : {});
      onChange(next);
      if (MODULES[id].places) onShow(addressOf(next, id)); else if (screens[0]) onShow(hrefOf(next, screens[0]));
      setProblem("");
    } catch (error) { setProblem((error as Error).message); }
  }
  return (
    <Group name={t("What it does")}>
      <ul className="flex flex-col gap-3">
        {modules(catalog, spec).filter(({ only }) => site || only !== "site").map(({ id, purpose, needs, has, places, place }) => (
          <li key={id} className="text-sm">
            <div className="flex items-start justify-between gap-3">
            <div><p>{name(id)}</p><p className="text-xs text-muted-foreground">{t(purpose)}</p>{needs && !has && <p className="mt-1 text-xs text-muted-foreground">{t("Needs your server")}</p>}</div>
            {has ? <span className="shrink-0 py-1 text-xs text-success">{t("Added")}</span> : <Button size="sm" aria-label={t("Add {name}", { name: name(id) })} onClick={() => add(id)}>{t("Add")}</Button>}
            </div>
            {places && place && <div className="mt-2"><PlaceField id={id} places={places} place={place} onChange={(to) => { const next = placeModule(spec, id, to, catalog); onChange(next); onShow(addressOf(next, id)); }} /></div>}
          </li>
        ))}
      </ul>
      {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}
    </Group>
  );
}

const DEFAULTS = { primary: "#1F6C9F", radius: 8, density: "comfortable", mode: "system", font: "system", look: "soft" };
export type Theme = NonNullable<Spec["theme"]>;
/** The same choices before and after the project exists. */
export function ThemeFields({ theme: chosen, onChange }: { theme?: Theme; onChange: (theme: Theme) => void }) {
  const { t, name } = useWords();
  const theme = { ...DEFAULTS, ...chosen };
  const pick = (id: "font" | "look" | "mode" | "density", label: string, values: string[], names: Record<string, string> = {}) => <Field label={t(label)}>{(control) => <Select {...control} value={theme[id]} onValueChange={(value) => onChange({ ...chosen, [id]: value })} options={values.map((value) => ({ value, label: names[value] ? t(names[value]) : name(value) }))} />}</Field>;
  return (
    <>
      <Field label={t("Color")}>{(control) => <input {...control} type="color" value={theme.primary} onChange={(event) => onChange({ ...chosen, primary: event.target.value.toUpperCase() })} className="h-10 w-full rounded-md border border-input bg-card p-1" />}</Field>
      {pick("font", "Font", ["system", "modern", "editorial", "classic", "technical", "friendly"])}
      {pick("look", "Look", ["soft", "line", "bold"])}
      {pick("mode", "Mode", ["system", "light", "dark"], { system: "Same as the device" })}
      {pick("density", "Density", ["comfortable", "compact"])}
      <Field label={t("Corner radius: {n}px", { n: theme.radius })}>{(control) => <input {...control} type="range" min={0} max={24} value={theme.radius} onChange={(event) => onChange({ ...chosen, radius: Number(event.target.value) })} className="w-full accent-primary" />}</Field>
    </>
  );
}

/** `base` is what the project was at the beginning. */
export function Controls({ spec, base, onChange, onShow }: { spec: Spec; base: Spec; onChange: (spec: Spec) => void; onShow: (address: string) => void }) {
  const { t, name: named, language } = useWords();
  const place = `${spec.format?.locale ?? "en-US"} ${spec.format?.currency ?? "USD"}`;

  const screens = spec.screens ?? {};
  const setZones = (id: string, zones: Record<string, any[]>) => onChange({ ...spec, screens: { ...screens, [id]: { ...screens[id], zones } } });
  const known = { ...base.screens, ...screens };
  const toggleScreen = (id: string, on: boolean) => {
    const next = Object.fromEntries(Object.entries(known).filter(([other]) => (other === id ? on : other in screens)));
    // An area leaves with its last screen, and comes back with the first one.
    const areas = Object.fromEntries(Object.entries({ ...base.areas, ...spec.areas }).filter(([area]) => Object.values(next).some((screen) => screen.area === area)));
    const extras = spec.kind !== "site" || Object.values(areas).some(({ frame }) => frame === "app");
    const { areas: _areas, features = base.features, ...rest } = spec;
    onChange({ ...rest, screens: next, ...(Object.keys(areas).length ? { areas } : {}), ...(extras && features ? { features } : {}) });
  };

  const [boardId, board] = Object.entries(screens).find(([, { structure }]) => structure === "dashboard") ?? [];
  const timeChart = board?.zones.charts?.findIndex(({ form }) => form !== "bar") ?? -1;

  const [tableId, zone] = Object.entries(screens).flatMap(([id, { zones }]) => ["table", "list"].filter((name) => zones[name]?.length).map((name) => [id, name]))[0] ?? [];
  const table = tableId ? screens[tableId].zones[zone][0] : undefined;
  const chosen: string[] = table?.features ?? [];
  const features = catalog.items.table.features!;
  const setFeature = (name: string, on: boolean) => setZones(tableId, { ...screens[tableId].zones, [zone]: [{ ...table, features: on ? [...chosen, name] : chosen.filter((other) => other !== name) }] });

  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => event.preventDefault()}>
      {spec.kind !== "components" && <Modules spec={spec} onChange={onChange} onShow={onShow} />}
      {Object.keys(known).length > 1 && (
        <Group name={t("Screens")}>
          {Object.entries(known).map(([id, screen]) => <Toggle key={id} label={screen.title} checked={id in screens} disabled={id in screens && Object.keys(screens).length === 1} onChange={(on) => toggleScreen(id, on)} />)}
        </Group>
      )}
      {(spec.kind !== "site" || Object.values(spec.areas ?? {}).some(({ frame }) => frame === "app")) && <Group name={t("Extras")}>
        {Object.entries(catalog.items["app-shell"].features!).map(([name, { purpose }]) => (
          <Toggle key={name} label={named(name)} note={t(purpose)} checked={spec.features?.includes(name) ?? false} onChange={(on) => onChange({ ...spec, features: on ? [...(spec.features ?? []), name] : spec.features?.filter((other) => other !== name) })} />
        ))}
      </Group>}
      <Group name={t("Content")}>
        <Field label={t("Name")}>{(control) => <Input {...control} value={spec.name} onChange={(event) => event.target.value.trim() && onChange({ ...spec, name: event.target.value })} />}</Field>
        <Field label={t("Language and currency")}>{(control) => <Select {...control} value={place} onValueChange={(next) => { const [locale, currency] = next.split(" "); onChange({ ...spec, format: { locale, currency } }); }} options={[...new Set([...PLACES, place])].map((value) => ({ value, label: placeName(value, language) }))} />}</Field>
      </Group>
      {board && (
        <Group name={t("Sections")}>
          {Object.entries(SECTIONS).map(([name, label]) => (
            <Toggle key={name} label={t(label)} checked={Boolean(board.zones[name]?.length)} onChange={(on) => setZones(boardId!, { ...board.zones, [name]: on ? base.screens?.[boardId!]?.zones[name] ?? [] : [] })} />
          ))}
          {timeChart >= 0 && (
            <Field label={t("Chart over time")}>{(control) => <Select {...control} value={board.zones.charts[timeChart].form} onValueChange={(form) => setZones(boardId!, { ...board.zones, charts: board.zones.charts.map((chart, index) => (index === timeChart ? { ...chart, form } : chart)) })} options={[{ value: "column", label: t("Columns") }, { value: "line", label: t("Lines") }, { value: "area", label: t("Area") }]} />}</Field>
          )}
        </Group>
      )}
      {table && (
        <Group name={t("Table features")}>
          {Object.entries(features).map(([name, { purpose, conflicts = {} }]) => {
            const blocker = chosen.find((other) => other in conflicts);
            return <Toggle key={name} label={named(name)} note={blocker ? t("Turn off {name} first", { name: named(blocker) }) : t(purpose)} checked={chosen.includes(name)} disabled={Boolean(blocker)} onChange={(on) => setFeature(name, on)} />;
          })}
        </Group>
      )}
    </form>
  );
}
