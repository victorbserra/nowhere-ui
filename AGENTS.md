# Working on Nowhere UI

Everything is in English: code, names, specs, messages and docs. The translations live in three places: `catalog/locales` (labels of the parts), `composer/texts.mjs` (sample texts of a project) and `playground/src/words.ts` (the Playground). Tests fail when a language is left behind.

## Design for reuse

Every addition must work outside the project that inspired it. Before adding a variant, check whether existing parts can be composed to meet the need.

- Identify the shared behavior. Keep brand assets, routes, credentials, analytics, business rules and provider-specific APIs in the consuming application.
- Give the common case useful defaults. Accept content, actions and data through typed props, slots or callbacks. Prefer a small composable API over switches for individual sites.
- Separate behavior from presentation when multiple designs need the same interaction. Let consumers preserve their own markup, theme, language and keyboard behavior.
- Demonstrate reuse in two distinct contexts with neutral examples or tests. For example, a deferred panel should work for both navigation and a filter panel. Check the relevant loading, failure and accessibility states.
- When adapting an existing interface, compare its controls, links, keyboard flow and visual output at mobile and desktop widths. Check the initial bundle. If a pattern only works for one site, keep the integration there and test a more general design in the Playground before promoting it to the catalog.

## Rules of the catalog

- Files in `catalog/src` are copied as they are. No templates, no placeholders. Only screens and config files are generated.
- An optional feature is its own file, exported as a `TableFeature` or `ChartForm`. The base file never imports it. That is what keeps an unused feature out of the project.
- Dependencies are found by following imports. Import inside the catalog with `@/` and double quotes.
- A new part needs an entry in `catalog/items.json`. A new package needs an exact version and license in `catalog/packages.json`. Only open licenses: MIT, Apache-2.0, ISC, BSD, and OFL for fonts.
- A part that can go anywhere in a page has `props` and an `example` in `items.json`. The example is checked, drawn and shown to agents, so it must be true to life. An element without one needs a story in `stories`, named after its id.
- A layout or section uses `@container` widths, not screen widths, and takes its colors from `data-tone`.
- An extra of the whole app is a feature of `app-shell`. A structure receives it as a prop and imports only its type, from `@/lib/parts`: importing the type from the part itself would bring its package.
- Declare a conflict on both features, with the reason the reader will see.
- Text for the reader goes in `catalog/src/lib/locale.tsx`, and in each file of `catalog/locales`.
- Colors come from the tokens in `theme.css`. Never a fixed color in a component.

## Rules of the Composer

- `compose.mjs`, `validate.mjs`, `page.mjs` (free pages), `modules.mjs`, `plan.mjs` and `site.mjs` (public sites) are pure and also run in the browser. Disk access lives in `project.mjs`.
- A spec is untrusted input. Any text that goes into code passes through `JSON.stringify` or `attr`.
- An option of the spec lives in two places: the rule in `validate.mjs` and its description in `schema.mjs`. A test compares them.
- `cli.mjs` and `mcp.mjs` only read input and show results. What they do is in `project.mjs`, `edit.mjs` and `csv.mjs`, so both do the same.
- Files in `src/parts` and `src/code` of a project belong to the person. Create them once, never write over them.
- `docs.mjs` writes the public reference from the catalog. Do not write reference pages by hand.
- A problem says where it is, what is wrong and how to fix it.

## Before finishing

`npm test`, `npm run typecheck`, `npm run typecheck:generated`. Then look at the change in the playground, in light and dark, with the keyboard, and at 390 px wide.
