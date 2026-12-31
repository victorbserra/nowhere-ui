# Performance in generated projects

Start with the smallest spec that supports the task. Compose the project and inspect its source. A public site and a signed-in application have different loading paths.

## First visit

- For a public site, keep the headline, primary action and navigation in generated HTML. Check the page with JavaScript disabled. Give images dimensions and reserve space for any loading placeholder.
- Keep the first theme decision before paint. Preload only fonts used above the fold. When changing a font, check both a cold load and a language switch for layout shifts.
- Split infrequent screens at the import boundary. Keep the application shell mounted and put Suspense close to each delayed panel. Give the fallback the same footprint as the final content.

## Following a link

[Navigation](catalog/src/lib/navigate.ts) warms same-origin links on pointer entry and keyboard focus. The generated loader should import code only. It receives a pathname, so query-specific data belongs in the displayed page. Keep logout and mutations out of this loader.

Hover, focus and a click share one pending import per path. A settled request leaves the pending map. A newer navigation supersedes an older one. Downloads, external links and modified clicks keep native browser behavior.

Use `<a href="/reports" data-no-prefetch>Reports</a>` to skip speculation for a large route. Explicit navigation still works. Warming pauses in hidden tabs and when the browser reports offline, data saving, slow 2G or 2G. Browser support for connection hints varies.

[Lazy screens](catalog/src/lib/lazy.ts) share a successful import between preload and rendering. A failed preload releases its promise for a later attempt. A failed render import has a reload guard to avoid looping after a deployment.

## Adapting a menu to an existing site

Keep your current trigger, panel and links. The [deferred panel hook](catalog/src/lib/use-deferred-panel.ts) controls when the code arrives. Use it from a client component with a stable loader for one panel type.

```tsx
const { panel: Menu, open, setOpen, loading, failed } = useDeferredPanel(
  () => import("./Menu").then(module => module.default)
);
```

Call `setOpen(true)` on activation. Reflect `loading` with `aria-busy` and render the panel once `Menu` is defined. Pass `open` and close with `setOpen(false)`. Keep the panel mounted for its closing animation. Escape during download cancels opening. The completed module stays available. A failed load lets the trigger retry. Pass a second argument of `true` only if you render an inline alternative when `failed && open`, as [SiteShell](catalog/src/structures/site-shell.tsx) does.

Use the dialog component for focus management once the panel opens. Check keyboard focus on close and compare the original and adapted views with the same fixture, viewport, fonts and theme. Include both closed and expanded states. For a fixed action above a bottom bar, add `env(safe-area-inset-bottom, 0px)` to its original offset and to the bar padding. Keep anchors and external contact links native.

Count every initially imported chunk, including shared dependencies. If deferring a small menu increases the total, inspect other static imports. A footer may need only a few labels from a large dictionary. Move those labels to their own file and import them from both the footer and the full dictionary.

## Adding a data service

These are application integration steps. A generated React project does not provision a server.

1. On a streaming server, render the public shell first. Check access before sending any protected section. Deduplicate session checks within one request and start independent authorized reads together.
2. If caching reads, include the account, organization, project, permissions revision, locale and input in the key. Evict affected entries on mutation and clear private state on sign-out. Never put credentials in a route preload.
3. For reversible edits, keep the previous value and a mutation ID. Restore it on rejection only if the edit is still current. Batch related changes on save. Wait for server confirmation before granting access.
4. For large lists, measure row rendering first. Window the visible rows with a small buffer and preserve focus. Move expensive pure transforms to a worker if they delay input. Send changed records instead of rebuilding every row.
5. Measure server, network and render times separately. Record cold and warm routes, layout shifts and input latency. Keep traces free of account payloads.

## Regression checks

Run from the library root with dependencies installed.

```sh
npm test
npm run typecheck
npm run typecheck:generated
npm run size
```

The [navigation tests](test/performance.test.tsx) cover duplicate loads, retry and opt-out. The [size check](test/size.mjs) builds two projects and checks compressed initial JavaScript and CSS per entry. These limits measure transfer size. To measure latency, repeat the same interaction under the same network and CPU conditions and compare the median and slowest runs.
