import { useStored } from "@/lib/storage";

type Groups = Record<string, Record<string, string | number | boolean | null>>;
const isGroups = (value: unknown): value is Groups => typeof value === "object" && value !== null && !Array.isArray(value);

/** Settings by group, kept in this browser only. To use a server, replace the body of `save`. */
export function useSettings(name: string, defaults: Groups) {
  const [stored, update] = useStored(name, isGroups);
  const value = (group: string) => ({ ...defaults[group], ...stored?.[group] });
  async function save(group: string, values: Groups[string]) {
    update((current) => ({ ...current, [group]: values }));
  }
  return { value, save };
}
