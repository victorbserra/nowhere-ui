# Nowhere UI

[26 interactive combos for agents and apps](COMBOS.md) · Experimental SDK, Playground, CLI and MCP.

An open library of React parts, made for AI agents as well as for people. Describe a site or an app in one file, or start from a CSV, and get a project with only the code and packages it uses.

`nowhere.json` says what the project has. The Composer checks it, refuses combinations that do not work, and copies tested source files into the project. The result is plain React, TypeScript and Tailwind CSS that you own: there is no runtime library behind it. The same spec always gives the same files. No AI is involved in composing.

![The Playground, with a shop made from a few choices](https://raw.githubusercontent.com/victorbserra/nowhere-ui/main/.github/playground.jpg)

See [agent interfaces with AG-UI and A2UI](AGENT-UI.md).

See [performance settings](PERFORMANCE.md) and the [weekly device test plan](WEEKLY.md).

[Generate an editable application](NEXT.md#application-export) for web, Expo, Kotlin or SwiftUI. See the [two-page example](examples/orders.json).

[Export one JSON screen to six targets](NEXT.md#portable-screens) from the Playground, CLI or MCP.

[Integrate with Next.js, Vue, Nuxt or React Native](NEXT.md) using the local CLI, the host agent or a component ZIP from the Playground.

Run `nowhere-ui audit --json` in an existing React project for a [local source review](NEXT.md#local-source-review). The same checks are available to the host agent through `audit_source`.

## Quick start

Use Node.js 20.19 or a newer supported LTS version.

```sh
npx nowhere-ui@latest playground
```

Open the local URL printed in your terminal. Choose a layout, then open **Colors → Color harmony** to try a palette. Use `--port 4197` if the default port is busy. Press Ctrl+C to stop.

For the examples below, install `npm install -g nowhere-ui` or replace `nowhere-ui` with `npx nowhere-ui@latest`.

## Made for AI agents

- Every part says what it is for, when to avoid it, its options and a valid example, in a form a program can read.
- A wrong option is refused before any code is written. The message has the path, the reason and the fix.
- An agent chooses parts and writes texts. It does not write the same buttons and tables again, so there is less to review.
- What the library does not have becomes a part of the project, found and checked like the others.
- The reference is public text: `llms.txt`, `llms-full.txt`, `catalog.json`, a JSON Schema, a Markdown page for each part, and a registry that the shadcn command line can install from. `npm run docs` writes all of it.
- The sites it makes can also be read by agents: HTML pages, a Markdown copy of each one, structured data and their own `llms.txt`.

## Combos

A combo is a situation solved from end to end: a spec that works, the reason of each choice, what changes when the need is another, when not to use it, and how to check the result. An AI reasons from it instead of starting from rules or from an empty page.

```bash
nowhere-ui combos "my team updates orders all day"
nowhere-ui combo team-updates-records
nowhere-ui create orders --combo team-updates-records
```

What can vary is not only text: most variations are changes that run on the model, and the tests make a project from every one of them. The combos are in `catalog/combos`.

## Start

Run `nowhere-ui playground` to open the visual editor. Say what you want to build, see it, change it and download the project. It speaks English, Portuguese, Italian and Spanish, and your draft stays in your browser.

On the command line:

```bash
nowhere-ui create clinic --type system --language pt    # from a few choices
nowhere-ui create shop --type shop --modules blog       # with only the modules you name
nowhere-ui create shop --data sales.csv      # screens made for your own data
nowhere-ui create shop --kit company-site    # a public site
nowhere-ui create shop --kit company-with-shop  # a site with a shop and an office inside
nowhere-ui create shop --kit customers       # or an app
```

With `--type` (`site`, `shop`, `tool`, `system`, `dashboard` or `assistant`), fixed rules write a complete spec, with its texts in `en`, `pt`, `it` or `es`. What you did not choose is decided for you and listed in `NEXT-STEPS.md`, together with everything still open, for you or your AI to go on. No invented record goes into the project.

With `--data`, the types come from the values: dates, numbers, money and short lists of options. It reads files from Excel in any country, and says when a value could mean two things.

## How much freedom you have

1. **Adjust.** Options, tones, fonts and features of each part.
2. **Compose.** A screen with structure `page` is a blank canvas: any part goes inside any layout, in any order. `nowhere-ui take-apart sales` turns a ready dashboard into one.
3. **Make a part.** `nowhere-ui new-part price-calculator --purpose "Works out a price"` gives a file in `src/parts` for your code. From then on it has options, is checked, and is found by the search.
4. **Write code.** `{ "use": "code", "name": "my-idea" }` opens a file in `src/code`, anywhere in a page. If it breaks, the rest of the page stays.

Your parts and code are created once and never changed by Nowhere UI. It only warns about fixed colors, pictures without a description and things the keyboard cannot reach.

## Parts from shadcn/ui

An app or a site made here is also a shadcn project. `npx shadcn@latest add calendar` writes the part in `src/components/ui`, and it takes the colors, corners and dark mode of your theme. The same works with the other registries that follow its format. Look in the catalog first: `nowhere-ui search "pick a date"`.

## Modules, and what is missing

A module is something the project does. It writes ordinary screens and data in `nowhere.json`, and brings what it depends on: `cart` also adds the shop.

```bash
nowhere-ui modules            # pages, blog, contact, catalog, cart, orders, account, roles, records, import, dashboard, assistant
nowhere-ui add-module cart
nowhere-ui missing            # what blocks the project, what somebody will miss, and ideas
```

Some work as they are (`ready`), and others need your server (`base`), and say for what. Their texts are samples, and `missing` reminds you until they are yours. It uses fixed rules, not AI: a cart without payment, a team area anyone can open, a list without search. Each item says why it matters, who can answer it, and the command that solves it when there is one.

## Look

`theme.look` changes the whole project: `soft` (light shadows), `line` (only outlines) or `bold` (strong borders). The greys take a little of the brand color, and in the dark the brand gets lighter to stay readable. Bands of a page take a `backdrop`: `glow`, `grid`, `dots` or `rays`. While you have no pictures, drawings in your colors take their place. `site.themeToggle`, or the `theme` extra in an app, lets each person choose light or dark.

### Layout and design.json

`layout.menu` of a site is `top`, `centered`, `floating`, `side` or `button`, and `layout.footer` is `columns`, `line`, `centered` or `large`. In an app, `layout.app` is `side`, `rail`, `top` or `floating`. `theme.colors` sets the background and the text of the page, for light and dark, and the other colors come from them.

In the Playground, **Design system** gives all of this as one `design.json`. Copy it, send it to your AI with your logo or your site, and paste the answer: it is checked, and then applied to the whole project. Agents do the same with `list_designs` and `apply_design`.

What comes out is a starting point for you and your AI to continue, not a finished site.

## Public sites

With `"kind": "site"`, each page is written as HTML, so it opens fast and can be found. The build also writes titles, descriptions, `sitemap.xml`, `robots.txt`, `llms.txt`, structured data and a 404 page. Each page loads only its own code, and links to pages that do not exist are refused.

Moving between pages does not load everything again: the code of a page comes when the person points at its link, and links stay normal links.

### Areas

A site can have parts with their own address and menu, like a shop, or a portal for customers:

```json
"areas": {
  "shop": { "title": "Shop", "frame": "site" },
  "office": { "title": "Office", "frame": "app", "menu": false }
}
```

A screen says where it is with `"area": "shop"`. The first one is at `/shop`, and the others after it. An area with frame `site` has public pages. One with frame `app` has any structure, like `dashboard` or `list-detail`, and stays out of search engines, `sitemap.xml` and `llms.txt`. That does not protect it: check on your server who is asking. The kit `company-with-shop` has both.

## Data

A source is a CSV `file`, or the `url` of an API with an optional `refresh` in seconds. `src/lib/api.ts` has what every call needs: a time limit, new tries only when they can help, and one request when many parts ask for the same thing. A list keeps the last good answer when the next one fails, and shows it at once after a reload, until the tab closes. 

Records that people change also work on a `url`. A change shows at once and goes to your server (`POST`, `PATCH` with only what changed, or `DELETE`). If the server refuses it, the list goes back, says why, and keeps the change to try again. `src/lib/server-records.ts` says what your server has to answer. The steps of a `wizard` wait for the server instead.

Call `forgetRemote` from `src/lib/remote.ts` when the person signs out. `send-form` sends a key with each message, so your server can ignore a repeated one. `ask-form` shows the text your server answers, such as a summary made by an AI, with your warning beside it.

## Change

```bash
nowhere-ui search "pick a date"
nowhere-ui explain chart-card                # options, an example, files and packages
nowhere-ui add-screen list-detail --data customers.csv
nowhere-ui set theme.primary "#0A7A5A"
nowhere-ui insert "screens.sales.zones.table[0].features" select
nowhere-ui unset "screens.sales.zones.charts[1]"
```

Or edit `nowhere.json` and run `apply`. The path in an error message is the path you give to `set`.

Files nobody touched are updated or removed. Files you edited are never overwritten: the new version goes to `.nowhere/incoming` for you to merge. Your data files are yours from the start.

Every command takes `--json`. The ones that write take `--preview`, which changes nothing.

## In a project you already have

```bash
nowhere-ui init
nowhere-ui add button table:sort,filter
```

## With an AI client

`nowhere-ui mcp --config` prints what to paste in the settings of a client that supports MCP. Start the client in the folder where the projects should be: the server does not read or write outside it.

| Tool | What it does |
|---|---|
| `find_combos`, `get_combo` | Start from a situation already solved, with its reasons |
| `plan_project` | A complete spec from a few choices, with what was decided and what is missing |
| `search_parts`, `describe_part` | Find a part, and see its options with a valid example |
| `get_kit`, `check_spec` | Start from a complete spec, and check one without writing |
| `create_project` | From a CSV file or a spec |
| `read_project` | The spec, and what is different in the files |
| `change_project` | Small changes by path, with preview |
| `add_screen`, `apply_project` | A screen that already works, or a whole new spec |
| `list_modules`, `add_module`, `what_is_missing` | What a project can do, every screen it takes, and what it still needs |
| `write_part`, `take_apart` | A part with your own code, and a ready screen opened to change freely |

It also offers the schema and the kits as resources, and a `build-app` prompt.

### Review an existing interface

Use the same eight read-only operations over local MCP, HTTP MCP or POST /v1/{operation}. The agent collects evidence in the browser or build tool. The service never visits a URL or executes the project.

| Operation | Output |
|---|---|
| audit_project | Inventory, prioritized findings, missing evidence and the next check |
| recommend_improvements | Ordered fixes for observed issues |
| configure_performance | Change loading and request options in a returned spec, or reset to defaults |
| performance_plan | Regressions against a baseline or budget and strategies for the selected context |
| design_review | Small targets, clipped labels and variants worth checking |
| accessibility_review | Accessible name, keyboard, focus and text contrast checks where supplied |
| reuse_analysis | Name matches, unmatched parts, packages and demo coverage |
| migration_plan | One candidate at a time with inspection, a sample when available, a gate and rollback |
| visual_parity | Matching, changed and unverified views |

For the first seven operations, pass any relevant subset of this example. Use the local MCP option `folder` to include direct component file names from a directory such as `src/components/ui` below the server root. It skips symlinks and never reads component contents. With HTTP, supply names in `parts`. A matching name is a lead to investigate. Verify the component's contract before adopting it.

```json
{
  "context": "public",
  "parts": ["Button", "DateField", "Sheet"],
  "metrics": { "initialKiB": { "observed": 105, "baseline": 100, "budget": 110 } },
  "controls": [
    { "id": "menu", "role": "button", "name": "Menu", "width": 44, "height": 44,
      "keyboard": true, "focusVisible": true, "textClipped": false, "contrast": 6 }
  ]
}
```

Choose public, workspace, conversation or checkout. Compare measurements collected under the same conditions. Include initialKiB, lcpMs, inpMs and cls when available. Send dimensions in CSS pixels and measured text contrast ratios. Empty reports do not establish accessibility or speed.

For `visual_parity`, submit `before` and `after` arrays. Each capture needs route, state, theme, locale, fixture, viewport (width and height), count (number of controls), image and controls. Use SHA-256 hex digests for the last two fields. Never include raw screenshots or credentials. For example, in a local Node test with a Playwright page and a stable fixture:

```js
import { createHash } from "node:crypto";
const hash = data => createHash("sha256").update(data).digest("hex");
async function capture(page, identity) {
  await page.evaluate(() => document.fonts.ready);
  const elements = await page.locator("button,a,input,select,textarea,[role=button]").evaluateAll(nodes =>
    nodes.filter(n => n.getClientRects().length).map(n => {
      const { x, y, width, height } = n.getBoundingClientRect();
      return [n.role || n.tagName, n.ariaLabel || n.textContent.trim(), n.getAttribute("href"), x, y, width, height];
    })
  );
  const { width, height } = page.viewportSize();
  return { ...identity, viewport: [width, height], count: elements.length,
    controls: hash(JSON.stringify(elements)), image: hash(await page.screenshot({ animations: "disabled" })) };
}
```

Pass the same identity (route, state, theme, locale, fixture) for each pair. Fix the browser version, scale, data, clock and interaction method. Capture mobile and desktop, closed and open panels, and keyboard focus as separate states. Exact image bytes are compared. Missing digests or unpaired views never count as a match. A changed fingerprint calls for inspection. A match covers only the submitted views.

### Generate a working demo

1. Call `get_combo` with `{"id":"manual-priority"}` or `{"id":"mobile-quick-reference"}`. Inspect the returned model and its checks.
2. Call `check_spec` with the model as `spec`. With local MCP, use `create_project` with that spec and a new folder. Set `preview: true` for a dry run. With HTTP, POST the spec to `/v1/make_project` with `samples: true` for invented kit rows. Write returned files in an empty folder.
3. Install dependencies and run `npm run build`, then `npm run preview`. Check the generated project locally. Keep credentials and any real data out of demo fixtures.

The call queue uses dnd-kit for manual row ordering. Focus a handle, press Space, use an arrow and press Space again. Sort and virtualization conflict with this drag implementation. The mobile example combines a bottom sheet, an accordion and a segmented date field. Neither demo provisions a shared backend. The catalog includes other optional parts and integrations. See `reuse_analysis` for coverage calculated from the generated projects.

## As an API

`nowhere-ui serve` opens, only on this computer, an API (`/v1/find_combos` and the others, described in `/openapi.json`) and an MCP at `/mcp`. They plan, check and give the files back, and never touch a folder, call an AI or keep what they receive. `createHandler` from `nowhere-ui/serve` is the same thing for a route of your site: tell it who is asking with `client`, because the limit of use is for each one.

## From code

```js
import { loadCatalog } from "nowhere-ui/catalog";
import { compose, validate } from "nowhere-ui/compose";
import { addScreen, edit, search } from "nowhere-ui/edit";
import { docs } from "nowhere-ui/docs";
import { addModule, missing } from "nowhere-ui/modules";
import { nextSteps, plan } from "nowhere-ui/plan";
import { schema } from "nowhere-ui/schema";

const { files, packages, warnings } = compose(spec, loadCatalog());
```

`compose`, `edit` and `schema` do not touch the disk and also run in the browser.

## Screens

| Structure | For |
|---|---|
| `page` | Anything: a blank canvas for sites and apps |
| `dashboard` | Following results: filters, numbers, charts and records |
| `list-detail` | Finding records, and creating, changing or deleting them |
| `wizard` | Importing a CSV file, or filling a long form in steps |
| `settings` | Options in groups |
| `auth` | Sign-in, creating an account and recovering the password |
| `assistant` | Working with an AI agent through AG-UI, with approvals |

## Extras for the whole app

Listed in `features`, at the top of the spec. One that is not listed leaves no file and no package.

| Extra | What it does | Package |
|---|---|---|
| `command` | Goes to a screen by name, with Ctrl + K | cmdk |
| `toast` | Short notices, with undo after deleting or changing records | sonner |
| `resize` | Lets people choose the width of an open record or result | react-resizable-panels |
| `theme` | Lets each person choose light or dark | |
| `motion` | Short animations between screens and panels | motion |

## What it does not do

Projects have no server and no database. Data comes from CSV files or from your API, and forms go to the address you give. Changes to records go to your API when the data has a `url`, and stay in the browser of each person when it is a file. Sign-in is a form that refuses everyone until you connect it, and it does not protect the other screens. The assistant gives sample answers until it has an `endpoint`.

## What is here

| Folder | Content |
|---|---|
| `catalog/src` | Source files: `layouts`, `ui` (elements), `sections` (bands of a site), `blocks`, `structures`, `lib`, `styles` |
| `catalog/items.json` | Purpose, features and conflicts of each part |
| `catalog/packages.json` | Exact version and license of each package |
| `catalog/combos` | Situations already solved, with the reasons |
| `catalog/kits` | Complete specs to start from |
| `composer` | Composer, command line, MCP server and API |
| `playground` | Visual editor |
| `stories` | Elements in Storybook: `npm run storybook`. It never goes into a project |

See [CONTRIBUTING.md](CONTRIBUTING.md) to help. MIT license.

[Performance guide for generated projects](PERFORMANCE.md)

## Headless WordPress

In the Playground choose **Other ways to begin → WordPress headless**. Preview a magazine, journal or library. Download a standalone static blog for an existing WPGraphQL installation. No new CMS or hosted API required.

Run **nowhere-ui wordpress magazine my-blog --language en** or request **wordpress_blog** via MCP. Other layouts are journal and library. Languages are en, pt, it and es. Run npm run demo inside the generated directory. Copy .env.example to .env on the build host, set WP_GRAPHQL_URL and BLOG_URL and run npm run sync. Use a clean build directory each time. Deploy only dist. Host directories with index.html support at the configured URL. The starter limits public posts to 1000, uses ASCII slugs and converts content to plain paragraphs. Images, embeds and custom blocks need a trusted renderer. Optional category and language filters use WordPress category slugs.
