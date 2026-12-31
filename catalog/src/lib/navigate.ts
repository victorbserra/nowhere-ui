import { performanceOptions } from "@/lib/performance";
/**
 * Moves between the pages of a site without loading everything again. Links stay normal links:
 * with a new tab, a file, another site or an error, the browser does what it always does.
 */
export interface NavigateOptions<Page> {
  /** The code of the page at a path, or nothing when there is none. */
  load: (path: string) => Promise<Page | undefined>;
  show: (path: string, page: Page) => void;
}

/** The link a person is about to follow inside this site. */
function linkOf(target: EventTarget | null) {
  const link = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
  return link && link.origin === window.location.origin && !link.hasAttribute("download") && (!link.target || link.target === "_self") ? link : null;
}

export function navigate<Page>({ load, show }: NavigateOptions<Page>) {
  if (!performanceOptions.clientNavigation) return;
  let current = window.location.pathname;
  let latest = 0;
  // Only share the current import. Never keep a cache of page data or credentials.
  const pending = new Map<string, Promise<Page | undefined>>();
  function request(path: string) {
    const current = pending.get(path);
    if (current) return current;
    const next = load(path).finally(() => { pending.delete(path); });
    pending.set(path, next);
    return next;
  }
  window.history.scrollRestoration = "manual";

  async function go(url: URL, change: () => void, scroll?: number) {
    const run = ++latest;
    let page: Page | undefined;
    // A failure is often a new version of the site, whose files have other names. A full load gets them.
    try { page = await request(url.pathname); } catch { page = undefined; }
    if (run !== latest) return;
    if (!page) return void window.location.assign(url.href);
    change();
    current = url.pathname;
    show(url.pathname, page);
    // After React draws.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (run !== latest) return;
      const place = url.hash ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
      // Tells people who use a screen reader or the keyboard that the page is another one.
      document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
      if (scroll === undefined && place) place.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: scroll ?? 0, behavior: "instant" });
    }));
  }

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = linkOf(event.target);
    if (!link || link.pathname === window.location.pathname) return;
    event.preventDefault();
    const url = new URL(link.href);
    void go(url, () => window.history.pushState(null, "", url));
  });
  window.addEventListener("popstate", (event) => {
    const url = new URL(window.location.href);
    if (url.pathname !== current) void go(url, () => {}, (event.state as { y?: number } | null)?.y ?? 0);
  });
  // Where the person was, for when they come back.
  let timer = 0;
  window.addEventListener("scroll", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { if (window.location.pathname === current) window.history.replaceState({ y: window.scrollY }, ""); }, 150);
  }, { passive: true });

  warm((link) => (link.pathname === current ? undefined : request(link.pathname)));
}

/** Gets the code of a page when the person points at its link, a moment before the click. */
export function warm(load: (link: HTMLAnchorElement) => Promise<unknown> | undefined) {
  if (!performanceOptions.prefetch) return () => {};
  const early = (event: Event) => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (navigator.onLine === false || document.hidden || connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType ?? "")) return;
    const link = linkOf(event.target);
    if (link && !link.hasAttribute("data-no-prefetch")) load(link)?.catch(() => {});
  };
  document.addEventListener("pointerover", early, { passive: true });
  document.addEventListener("focusin", early);
  return () => {
    document.removeEventListener("pointerover", early);
    document.removeEventListener("focusin", early);
  };
}
