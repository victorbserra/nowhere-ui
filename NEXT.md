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

Run `nowhere-ui mcp --inspect-only --config` from a stable installation. Register the printed command in the client's MCP settings and set its working directory to the project root. This mode registers only audit_source, inspect_next and plan_next. Omitting --inspect-only enables the full local tool set including project writes. Let the host agent use its own permission checks for shell commands.

1. Call `inspect_next` with `{"folder":".","parts":["deferred-panel"]}`. Check routes, missing packages and conflicts. Use a workspace-relative folder for a monorepo.
2. Use `plan_next` with `{"src":true,"parts":["button"]}` for the portable plan. The HTTP version has no local filesystem access. The Playground uses this same component selection under Next.js. Its ZIP includes next-plan.json. Review paths before copying files.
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
