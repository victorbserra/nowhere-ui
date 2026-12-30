import { createContext, use, useEffect, useMemo, useState, type ReactNode } from "react";
import { LocaleProvider } from "@/lib/locale";
import { LOCALES } from "../../composer/plan.mjs";
import { catalog } from "./catalog";
import { LANGUAGE_NAMES, SAID, WORDS, type Language } from "./words";

const LANGUAGES = Object.keys(LANGUAGE_NAMES) as Language[];
const known = (tag?: string | null) => LANGUAGES.find((one) => one === tag?.slice(0, 2).toLowerCase());

/** The one in the address, so a site can choose it. Without it, the one of the browser. */
export const firstLanguage = (search: string, preferred: readonly string[]): Language => known(new URLSearchParams(search).get("lang")) ?? preferred.map(known).find(Boolean) ?? "en";

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));

export function translator(language: Language) {
  const at = LANGUAGES.indexOf(language) - 1;
  const t = (text: string, values: Record<string, string | number> = {}) => fill(at < 0 ? text : WORDS[text]?.[at] ?? text, values);
  /** The name of a module, a feature or a look, from its id. */
  const name = (id: string) => t(id[0].toUpperCase() + id.slice(1));
  /** What `missing` and `plan` found, which comes in English with a code. */
  const say = ({ code, what, why, about = [] }: { code: string; what: string; why: string; about?: string[] }) => {
    const pair = at < 0 ? undefined : SAID[code]?.[at];
    if (!pair) return { what, why };
    const values = { ...about.map((one) => (code === "depends" ? name(one) : one)) } as unknown as Record<string, string>;
    return { what: fill(pair[0], values), why: fill(pair[1], values) };
  };
  return { t, name, say };
}

const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void } & ReturnType<typeof translator>>(null!);
export const useWords = () => use(LanguageContext);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(() => firstLanguage(window.location.search, navigator.languages));
  useEffect(() => {
    document.documentElement.lang = LOCALES[language][0];
    // The address follows the choice, so a reload or a shared link opens in the same language.
    const url = new URL(window.location.href);
    if (url.searchParams.get("lang") === language) return;
    url.searchParams.set("lang", language);
    window.history.replaceState(window.history.state, "", url);
  }, [language]);
  const value = useMemo(() => ({ language, setLanguage, ...translator(language) }), [language]);
  return <LanguageContext value={value}><LocaleProvider locale={LOCALES[language][0]} labels={catalog.locales[language]}>{children}</LocaleProvider></LanguageContext>;
}
