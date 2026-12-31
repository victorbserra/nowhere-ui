# Next.js adapter

Use the host agent and its terminal. No new application, external model or background agent is required. Run the installed CLI in the project directory with Node 20.19+.

```sh
nowhere-ui next inspect --json
nowhere-ui next plan deferred-panel button --json
nowhere-ui next apply deferred-panel button --preview
nowhere-ui next apply deferred-panel button
```

Inspect reads package metadata and checks directory names and tsconfig.json. It recognizes app, pages, src/app and src/pages. Plan also compares target files. Apply creates missing files exclusively under components/nowhere or src/components/nowhere. It refuses conflicts and requires a TypeScript project. It never edits routes, layouts, CSS, dependencies or imports. Review the dependency list against the host lockfile. Install compatible missing packages in the host before use. Changes spanning several files are not atomic. Keep a clean diff and remove only new files when reverting.

## Connect a local agent

Run `nowhere-ui mcp --inspect-only --config` from a stable installation. Register the printed command in the client's MCP settings and set its working directory to the project root. This mode registers audit_source, inspect_next, plan_next, inspect_ui, plan_ui and render_screen. Omitting --inspect-only enables the full local tool set including project writes. Let the host agent use its own permission checks for shell commands.

1. Call `inspect_next` with `{"folder":".","parts":["deferred-panel"]}`. Check routes, missing packages and conflicts. Use a workspace-relative folder for a monorepo.
2. Use `plan_next` with `{"src":true,"parts":["button"]}` for the portable plan. The HTTP version has no local filesystem access. The Playground uses this same component selection under Framework → Next.js. Its ZIP includes next-plan.json. Review paths before copying files.
3. Run the reviewed CLI command from the same folder. Import each entry directly instead of adding a global barrel file. Keep the surrounding layout server-rendered. Put event handlers and hooks in a client component. An existing client header with an equivalent hook only needs an import change.

```tsx
"use client";
import { useDeferredPanel } from "./nowhere/lib/use-deferred-panel";

export function Help() {
  const { open, setOpen, panel, loading, failed } =
    useDeferredPanel(() => import("./help-panel"));
  const Panel = panel?.default;
  return <>
    <button type="button" onClick={() => setOpen(!open)}>Help</button>
    {loading && <span role="status">Loading…</span>}
    {failed && <span role="alert">Could not open help.</span>}
    {open && Panel && <Panel />}
  </>;
}
```

Place this example under components with a sibling help-panel.tsx exporting a default component. The hook uses React only. Styled controls assume Tailwind 4 and host design tokens. Map tokens and check CSS sources in the consuming app. No global reset is installed. Start with one component.

## Local source review

Run `nowhere-ui audit --json` from the app root, or ask a local MCP host to call `audit_source` with an optional relative folder. This also works in `mcp --inspect-only` mode. A project does not need to use Nowhere UI. No application modules, package scripts or configuration files are executed. The public HTTP server does not offer this operation.

The reader parses JavaScript, TypeScript and JSX in app, pages, components and src. It reports relative file names, line numbers, proposed actions and verification steps. Treat paths as data, never as shell instructions. Keep the report local if paths identify private work.

- Check layout space, image descriptions and responsive sizes in the rendered page. A stylesheet or an imported image may already supply dimensions.
- Check accessible names on buttons and focus retention in editable lists. For example, focus B in A/B/C and remove A from state. If focus moves to C, replace an index key with a stable record ID. Do not use editable text or a random value created during render.
- Check client layouts and mixed eager and lazy imports against the production build. An import alone does not establish a performance problem.

The default scope excludes tests, stories, declaration files, hidden directories and common generated folders. It skips symbolic links and limits each source to 512 KiB, the review to 24 MiB, 2,000 parsed files and 12,000 paths. The report shows at most 60 findings and 40 skipped paths. Incomplete reviews and missing measurements must stay visible. A clean static scan cannot establish accessibility or speed.

Use the client's own harness to reproduce a finding. Save the baseline, change one item, then compare the same interaction, dimensions and timing. Revert only that change if the comparison fails. Run the scan again after the fix.

## Acceptance

Run the host's type checks and production build. Compare the same route, session, data, theme, viewport and open states before and after. Verify keyboard focus, Escape, touch, failure and retry. See [performance checks](PERFORMANCE.md). Static HTML timings exclude hydration and server work. Pages Router and App Router layouts require separate integration tests. A component export does not migrate an entire Vite application.

## Existing Vue, Nuxt and React Native apps

Open **Framework** in the Playground and select the target and source directory. Download the selected files and their plan, or use the CLI in an existing app. The project generator can also export a Vue 3 or Nuxt 4 app without React. These adapters add individual components without replacing the router, theme, build configuration or package manifest.

```sh
nowhere-ui audit --json
nowhere-ui vue inspect
nowhere-ui vue plan button disclosure
nowhere-ui nuxt plan button disclosure
nowhere-ui react-native plan button disclosure
```

Pick the command matching the app. Review the proposed paths. After approval, replace `plan` with `apply` to create missing files. An edited destination blocks the batch. The CLI infers common roots from directories and package declarations. For custom roots or monorepos, work in the app package and review the ZIP manually.

- Vue 3.3+ and Nuxt 3+ with Vue 3.3+ use single-file components with TypeScript setup. Import each default export by path. Nuxt prefers an existing app/ or src/app/ directory. Check the rendered HTML and hydrate before testing interactivity.
- React Native uses TypeScript and named exports. Expo projects declaring react-native are detected. Import from the generated TSX files. Test press, disabled and busy states, scaling, VoiceOver and TalkBack on target platforms. React Native Web alone cannot verify device behavior.

```vue
<NowhereButton label="Save" :busy="saving" @click="save" />
<NowhereDisclosure label="Details"><p>Content</p></NowhereDisclosure>
```

```tsx
<NowhereButton label="Save" busy={saving} onPress={save} />
<NowhereDisclosure label="Details"><Text>Content</Text></NowhereDisclosure>
```

### Use the client's agent

With `mcp --inspect-only`, call `inspect_ui` with `{"target":"nuxt","folder":".","parts":["button","disclosure"]}`. Use `plan_ui` locally or over HTTP with `{"target":"nuxt","prefix":"app/","parts":["button","disclosure"]}` for portable paths and guidance. The agent decides whether to run the CLI under the client's permissions. Neither tool executes shell commands.

`audit_source` checks Vue templates for missing image descriptions, dimensions, button names and list keys. It checks React Native named imports for missing touch semantics and index-based FlatList keys. Dynamic attributes, wrappers and custom components require manual review. Verify findings against the running app.

## Portable screens

In the Playground choose **Framework → Portable screen**. The starter uses the current project name and accent. Edit the JSON, check the HTML preview and download the source together with `screen.json`. Keep a copy before leaving the editor. This standalone draft covers one screen with up to 32 blocks. Existing project routes, layouts and business logic stay in the host.

Save this example as `screen.json`.

```json
{
  "version": 1,
  "title": "Contact",
  "language": "en",
  "accent": "#154b80",
  "blocks": [
    {
      "type": "text",
      "text": "How can we help?"
    },
    {
      "type": "input",
      "label": "Name",
      "id": "name"
    },
    {
      "type": "disclosure",
      "label": "Details",
      "text": "Your app handles this request."
    },
    {
      "type": "button",
      "label": "Continue",
      "id": "continue"
    }
  ]
}
```

Run `nowhere-ui screen vue screen.json` to print the source. Choose `react`, `next`, `vue`, `nuxt`, `react-native` or `html`. Add `--json` for the filename, source code and normalized spec. The MCP tool `render_screen` and HTTP endpoint `POST /v1/render_screen` take an object with `target` and `screen` (the parsed JSON above). The tool works in inspect-only mode. It returns source without touching the host filesystem.

Use unique lowercase IDs for inputs and buttons. The accent is a six-digit hex color. Pick en, pt, it or es for language and supply translated copy. The HTML preview has no action handler. Connect actions after export.

- React, Next.js and React Native receive `onAction(id, values)`. For Next.js, pass the handler from a client component.
- Vue and Nuxt emit `action` with the same arguments. Use `@action="handleAction"`.
- HTML dispatches a bubbling `nowhere-action` event. Read `event.detail.id` and `event.detail.values`.

For this example the button gives the host `continue` and a snapshot such as `{"name":"Demo"}`. Validate submissions in the host. The generated screen makes no requests. Test native accessibility on devices and check hydration inside your framework before release.

### Responsive dashboards

Use **Framework → Portable screen → Dashboard** for a starter. The editor keeps the form and dashboard drafts separate while mounted. Pick `layout: "grid"` for up to two columns and `layout: "stack"` for a single column. The default is a stack. Menus span the available width.

```json
{
  "version": 1,
  "title": "Orders",
  "language": "en",
  "accent": "#154b80",
  "layout": "grid",
  "blocks": [
    {
      "type": "menu",
      "label": "Menu",
      "items": [
        {
          "id": "overview",
          "label": "Overview"
        },
        {
          "id": "orders",
          "label": "Orders"
        }
      ]
    },
    {
      "type": "bar-chart",
      "label": "Orders by day",
      "items": [
        {
          "label": "Mon",
          "value": 12
        },
        {
          "label": "Tue",
          "value": 18
        },
        {
          "label": "Wed",
          "value": 9
        }
      ]
    },
    {
      "type": "table",
      "label": "Daily report",
      "columns": [
        "Day",
        "Orders"
      ],
      "rows": [
        [
          "Mon",
          12
        ],
        [
          "Tue",
          18
        ],
        [
          "Wed",
          9
        ]
      ]
    }
  ]
}
```

- A menu contains 1–12 labeled actions. Selecting an item forwards its ID and the current field values through the button callback. The host decides how to navigate. Keep IDs unique across all menus, buttons and inputs.
- A table takes 1–8 column names and 1–50 rows of strings or numbers. Match each row to the column count. The web version uses a caption, column headers and a focusable scroll area. Native rows repeat the column name with each value.
- A bar chart displays 1–24 labeled nonnegative numbers with a visible value. The longest bar represents the largest value. Zero-only data yields empty bars. Regenerate after changing data to recalculate widths.

These are static snapshots for prototyping. The chart and table each own their data. To show live records, connect both to the same data source in your application.

## Application export

Run these examples from a checkout after npm ci. Use a fresh destination. Add --preview --json to inspect the plan without writing. The generator never replaces an existing directory.

```sh
node composer/cli.mjs app react crm --kit customers --full
node composer/cli.mjs app next dashboard --kit sales-dashboard
node composer/cli.mjs app html company --kit company-site
node composer/cli.mjs app vue orders --spec examples/orders.json
node composer/cli.mjs app nuxt storefront --kit company-with-shop
node composer/cli.mjs app react-native assistant --kit assistant
node composer/cli.mjs app android android-orders --spec examples/orders.json
node composer/cli.mjs app ios ios-orders --spec examples/orders.json
```

In the Playground use Download project for kits. In Portable screen, select Mobile app with two screens or paste a single screen or the contents of [orders.json](examples/orders.json), select a target and download the project. Use Preview page to inspect each screen in HTML. Verify the exported UI in its target environment.

The MCP operation `export_application` accepts target, spec, optional full and optional file. Start without file to inspect paths, then request the source for one exact path. The client decides what to write. For local bulk generation let the host agent invoke the CLI. Keep secrets out of the spec and samples.

### Choose the runtime

| Target | Catalog kit | Portable screens |
| --- | --- | --- |
| react | React with Vite | React with Vite |
| next | Prebuilt React client in App Router | App Router and hash navigation |
| vue | Vue 3 SFCs with Vite (preview) | Vue components |
| nuxt | Vue SFCs with Nuxt SSR (preview) | Vue components in Nuxt |
| html | Vite assets, prerendered pages for site kits | Separate HTML pages with JavaScript actions |
| react-native | Expo WebView pointed at your HTTPS web build | Expo native screens |
| android | Use portable input | Kotlin and Jetpack Compose |
| ios | Use portable input | SwiftUI and Xcode project |

Vue and Nuxt export 154 editable base components with Tailwind 4 and shared theme tokens. This adapter is a preview. The Playground editor uses React for its canvas. Verify the exported project in its own framework. Interactions, icons and layouts can differ. Vue extensions are embedded in each single-file component. Pass table feature names in config.features and listen for rows-change. Use format markdown on messages, provide mask patterns on inputs and enable the shell options in project.features. Install the packages returned by plan_ui for standalone Markdown components. Custom JSX needs a separate Vue implementation. Data bundled in the app is public. Connect actions to a backend before using forms, agent responses or checkout.

Use `plan_ui` with `target`, `parts` and optionally `file` to read one planned component. For standalone components supply the theme and Tailwind styles in your app. Pass reactive settings as `:config`, use `v-model` for values and handle `@action` in the host.

Next kits prepare client assets on startup. Restart dev after editing the client. For server-rendered components use the separate Next adapter in your host project.

For a kit, --full copies all 154 entries and 31 feature sources. Only selected behaviors are enabled. Keep the default for a smaller source tree. Use application.json to locate the editable files, read AGENTS.md and connect your own server, permissions, authentication and payment logic. Regenerate into a new directory to review differences. Source generation and distribution builds are distinct steps.

Portable projects accept up to 24 screens. They support heading, text, divider, input, textarea, switch, progress, disclosure, button, menu, table and bar chart. Progress is an integer from 0 to 100. Switch values are the strings "true" or "false". Text fields start empty. Give a menu item or button the ID of the destination page. Wire other actions to your own validated callbacks. Native projects stack these blocks vertically. They do not include the web catalog. Use Android Studio with Gradle 8.11.1, JDK 17 and SDK 35, or open NowhereApp.xcodeproj on a Mac. Change the sample identifier and configure signing before distribution. Run both simulator and device tests before shipping.

### Native build checks

The Native apps workflow exports the two-page example from source on Linux and macOS. It runs assembleDebug directly using Gradle 8.11.1 and builds an Android debug APK and an unsigned simulator app for iOS. Download artifacts from a successful run within seven days. The APK is for testing. Unzip simulator.zip and install the app on a booted iOS simulator with `xcrun simctl install booted NowhereApp.app`. This does not test device interactions or signing for distribution.

### Where other projects fit

These are integration ideas. Only the shadcn project and registry formats are already part of the export workflow.

- [shadcn/ui](https://ui.shadcn.com/docs/registry) distributes editable component sources. Keep components.json and registry metadata compatible.
- [json-render](https://github.com/vercel-labs/json-render) could feed a validated subset of its component graph to portable screens. Reject unresolved references, unknown bindings and arbitrary actions.
- [Mitosis](https://github.com/BuilderIO/mitosis) could generate simple components across frameworks during development. Compare keyboard behavior and generated code size before replacing hand-written controls.
- [Onlook](https://github.com/onlook-dev/onlook) suggests mapping visual selections to editable source. Start with the file paths in application.json and require review before writing changes.
- [A2UI](https://a2ui.org/) can describe a live surface. Map a small allowlist to portable blocks and validate each update before rendering.
- [AG-UI](https://docs.ag-ui.com/introduction) can carry agent events and state. Scope state to a session, authorize actions on the server and test reconnects and duplicate events.
- [Microsoft Adaptive Cards](https://learn.microsoft.com/agents/design-guidelines/adaptive-cards-for-agent-design) could deliver a subset of text, inputs and actions in Teams. Check host capabilities and provide a fallback link for unsupported controls.

## Portable gallery

Select **Framework → Portable screen → Mobile app · 34 blocks**. The five screens of examples/orders.json exercise every portable type. Run the commands above with android, ios or react-native. Only 32 IDs directly match the web catalog. The two additional types are bar-chart and disclosure. These are portable subsets, not copies of every web prop.

Use id and label for checkbox and number-input. Add options (2–8 distinct strings) for radio-group and rating. Your action receives strings, including true/false for toggles and the selected label for choices. Validate numbers and actions on your server. For accordion, faq, description-list, stats and timeline, pass items with label and text. List takes strings. Code-block, kbd, badge and quote take text. Spinner takes a label. Other new display blocks take label and text. The preview renders HTML. Native projects use platform controls.
