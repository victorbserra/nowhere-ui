import { lazy, type ComponentType } from "react";

const RELOADED = "nowhere:reloaded";

/** After a new version is published, the files of the old one may be gone. One full load gets the new ones. */
async function withFresh<T>(load: () => Promise<T>): Promise<T> {
  try { return await load(); } catch (error) {
    let last = 0;
    try {
      last = Number(sessionStorage.getItem(RELOADED));
      sessionStorage.setItem(RELOADED, String(Date.now()));
    } catch { last = Date.now(); }
    if (Date.now() - last < 60_000) throw error;
    window.location.reload();
    return new Promise(() => {});
  }
}

/** A screen whose code only comes when it opens, or a moment before, with `preload`. */
export function screen(load: () => Promise<ComponentType>) {
  let code: Promise<ComponentType> | undefined;
  const preload = () => code ??= load().catch(error => {
    code = undefined;
    throw error;
  });
  return { Screen: lazy(() => withFresh(preload).then((Screen) => ({ default: Screen }))), preload };
}
