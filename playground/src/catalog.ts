import items from "../../catalog/items.json";
import assistantKit from "../../catalog/kits/assistant/nowhere.json";
import siteKit from "../../catalog/kits/company-site/nowhere.json";
import shopKit from "../../catalog/kits/company-with-shop/nowhere.json";
import ordersCsv from "../../catalog/kits/company-with-shop/orders.csv?raw";
import customersKit from "../../catalog/kits/customers/nowhere.json";
import customersCsv from "../../catalog/kits/customers/customers.csv?raw";
import salesKit from "../../catalog/kits/sales-dashboard/nowhere.json";
import salesCsv from "../../catalog/kits/sales-dashboard/sales.csv?raw";
import es from "../../catalog/locales/es.json";
import it from "../../catalog/locales/it.json";
import pt from "../../catalog/locales/pt.json";
import packages from "../../catalog/packages.json";
import type { Design, DesignTheme } from "../../composer/design.mjs";
import { createCatalog } from "../../composer/compose.mjs";

const PREFIX = "../../catalog/src/";
const raw = import.meta.glob<string>("../../catalog/src/**/*", { query: "?raw", import: "default", eager: true });

export const catalog = createCatalog({
  items, packages, locales: { pt, it, es }, samples: { "sales.csv": salesCsv, "customers.csv": customersCsv, "orders.csv": ordersCsv },
  files: Object.fromEntries(Object.entries(raw).map(([path, text]) => [path.slice(PREFIX.length), text.replace(/\r\n/g, "\n")])),
});

export interface Spec {
  components?: Record<string,string[]>;
  performance?: Partial<typeof import("../../composer/performance.mjs").defaults>;
  version: number;
  name: string;
  kind?: string;
  theme?: DesignTheme;
  layout?: Design["layout"];
  format?: { locale?: string; currency?: string };
  features?: string[];
  areas?: Record<string, { title: string; frame: string; path?: string; menu?: string | false }>;
  data?: Record<string, unknown>;
  screens?: Record<string, { title: string; brief?: Partial<Record<"goal" | "access" | "actions" | "loading" | "empty" | "failure" | "acceptance", string>>; structure: string; area?: string; data?: string; zones: Record<string, any[]> }>;
}
export const KITS: Record<string, Spec> = { "company-site": siteKit as Spec, "company-with-shop": shopKit as Spec, "sales-dashboard": salesKit, customers: customersKit, assistant: assistantKit };
