import type { Preview } from "@storybook/react-vite";
import { useEffect } from "react";
import { LocaleProvider } from "@/lib/locale";
import pt from "../catalog/locales/pt.json";
import "../playground/src/styles.css";

const choice = (name: string, items: string[]) => ({ description: name, toolbar: { title: name, items, dynamicTitle: true } });

const preview: Preview = {
  parameters: { layout: "padded", a11y: { test: "error" } },
  globalTypes: { theme: choice("Theme", ["light", "dark"]), density: choice("Density", ["comfortable", "compact"]), language: choice("Language", ["en-US", "pt-BR"]) },
  initialGlobals: { theme: "light", density: "comfortable", language: "en-US" },
  decorators: [
    (Story, { globals: { theme, density, language } }) => {
      useEffect(() => { Object.assign(document.documentElement.dataset, { theme, density }); document.documentElement.lang = language; }, [theme, density, language]);
      return <LocaleProvider locale={language} currency={language === "pt-BR" ? "BRL" : "USD"} labels={language === "pt-BR" ? pt : undefined}><Story /></LocaleProvider>;
    },
  ],
};
export default preview;
