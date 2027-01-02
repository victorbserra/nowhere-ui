# Changelog

## 0.2.1

- Navigate nested grids, cards and buttons in the sketch. Get started with chat, a project archive or local MCP.
- Configure agent discovery for web exports, plan tracking with consent denied by default and preview sample images.
- Validate the supplied palette before applying contrast corrections to previews.

- Playground for three sizes. On a phone: tabs at the bottom, one row of controls, options in a sheet, and the parts and fields of the sketch in a panel that opens over the lower half. On a tablet: the same panel at the side. On a desktop: one header row, and the preview at the width of a tablet or a phone.
- Playground colors: white page, blue surfaces, and controls that always stand out from what is behind them.

## 0.2.0

Interactive combo exports, a shared local renderer, optional board sync and reusable agent bindings. See COMBOS.md for host requirements and mobile limitations.

## 0.1.0

- Run the bundled Playground with `npx nowhere-ui playground`. Compare layout previews and choose from seven harmonies on the color wheel.

- Catalog of layouts, elements, sections, blocks and structures, with five kits: `company-site`, `company-with-shop`, `sales-dashboard`, `customers` and `assistant`.
- Free pages, parts of the project and code slots.
- Public sites written as HTML, with what search engines and AI agents read.
- Areas: a shop or an app inside a site, each one with its address and menu.
- Pages and screens that load on their own, a moment before the click, and a limit for their weight (`npm run size`).
- Combos: three situations solved from end to end, with reasons and variations that are tested.
- Records changed on your server, with an immediate answer that goes back when the server refuses. An open form follows what others change, and only sends what the person changed.
- `ask-form`: sends a text and shows the answer of your server.
- API and stateless MCP (`serve`), to plan and check from outside.
- Data from an API, with new tries, shared requests and refresh.
- Public reference for agents: `llms.txt`, catalog, schema, a page for each part and a shadcn registry.
- Composer that checks a spec and writes only what it uses.
- Command line: `create` from a CSV file, a kit or a spec, `search`, `explain`, `schema`, `modules`, `add-module`, `missing`, `add-screen`, `new-part`, `take-apart`, `set`, `unset`, `insert`, `add`, `remove`, `apply` and `check`, with `--json` and `--preview`.
- Twelve modules, from a blog to a cart and an account, and rules that say what a project is missing.
- Fields, lists, menus, dialogs, cards and steps with many more options, and tables with fourteen features: each one only enters when it is used.
- Generated projects accept parts of shadcn/ui and of its registries, in the colors of the project.
- A long list of options in a form becomes a search by itself.
- Three looks, neutrals tinted by the brand, backdrops, and drawings in place of missing pictures.
- MCP server with twenty tools, the schema and the kits as resources, and a prompt.
- A planner: from a type of project, a name and the columns of your data to a complete spec, with what it decided alone and what is missing. On screen, with `create --type` and as the tool `plan_project`.
- Projects and Playground in English, Portuguese, Italian and Spanish.
- Five menus and four footers for a site, four menus for an app, seven layouts to start from and twelve color schemes, all changed from a second menu in the Playground.
- `design.json`: colors, letters and layout in one file, to copy, send to an AI and bring back. A color nobody could read is refused.
- Blog, catalog and contact can be a page of the site, a band of the home page or, except contact, a part of their own.
- Playground that starts from your choices, with undo, a draft in the browser and the steps to go on with your AI. Storybook.
