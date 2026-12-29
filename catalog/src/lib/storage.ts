import { useEffect, useState } from "react";

const KEY = "nowhere:";

/** `null` when there is nothing saved, or it cannot be read. */
function read<T>(name: string, isValid: (value: unknown) => value is T): T | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY + name) ?? "null");
    return isValid(value) ? value : null;
  } catch {
    return null;
  }
}

/** Keeps a value in this browser. It throws when the browser refuses to save. */
export function useStored<T>(name: string, isValid: (value: unknown) => value is T) {
  const [value, setValue] = useState(() => read(name, isValid));
  useEffect(() => {
    const listen = ({ key }: StorageEvent) => { if (key === KEY + name || key === null) setValue(read(name, isValid)); };
    window.addEventListener("storage", listen);
    return () => window.removeEventListener("storage", listen);
  }, [name, isValid]);
  /** Starts from what is saved now, so another tab does not lose its changes. */
  function update(change: (current: T | null) => T) {
    const next = change(read(name, isValid));
    localStorage.setItem(KEY + name, JSON.stringify(next));
    // The browser only tells the other tabs. This tells every part of this page.
    window.dispatchEvent(new StorageEvent("storage", { key: KEY + name }));
  }
  return [value, update] as const;
}
