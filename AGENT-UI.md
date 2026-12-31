# Agent interfaces

Import the two optional entry points independently. Static application generation still works without a running agent. The public package contains no server credentials or private service implementation.

## Read an AG-UI run

```js
import { readRun } from "nowhere-ui/ag-ui";

const response = await fetch("/agent", {
  method: "POST",
  headers: { Accept: "text/event-stream", "Content-Type": "application/json" },
  body: JSON.stringify(input),
  signal
});
const result = await readRun(response, {
  threadId: input.threadId, runId: input.runId,
  onEvent(event) {
    if (event.type === "CUSTOM" && event.name === "progress" && typeof event.value === "string")
      statusElement.textContent = event.value;
  }
});
```

This helper uses the AG-UI client SSE parser and core event types. It accepts one run per response and bounds the stream to 2 MiB by default. Use the official HttpAgent for full conversation state and tool execution. The host must authenticate requests and validate application payloads before rendering. The optional server helper `runResponse({threadId, runId, signal}, async (signal, send) => result)` sends lifecycle events, custom progress and a terminal result. The host supplies the request protocol, authorization and persistence.

## Bind a React component to A2UI 1.0

Install a compatible React renderer in your app. This example uses @a2ui/react 0.17.1 and @a2ui/web_core 0.18.0. Supply the real components from your own app, including ones copied by the composer.

```jsx
import { A2uiSurface, createComponentImplementation } from "@a2ui/react";
import { bindParts, createRuntime, parts } from "nowhere-ui/a2ui";
import { Button } from "./ui/button/button";

const id = "https://example.org/catalog/v1";
const bindings = bindParts(createComponentImplementation, {
  button: { retry: () => <Button onClick={retry}>Retry</Button> }
});
const processor = createRuntime(id, bindings);
processor.processMessages({
  version: "1.0",
  createSurface: { catalogId: id, surfaceId: "help", components: [
    { id: "root", component: "NWButton", slot: "retry" }
  ] }
});
const view = <A2uiSurface surface={processor.model.surfacesMap.get("help")} />;
```

Create one processor per session and dispose it on unmount. Only register slots the user may access. A slot selects a trusted local render function. It never accepts arbitrary props, URLs or code from an agent. Validate all actions again on the server. To add a second context, bind a read-only metric to a local data store with `metric: { total: () => <OrderTotal /> }`. For interactive data model bindings supply your typed A2UI implementations to createRuntime directly.

`parts` lists all 154 catalog IDs, stable component names, source paths and exports. Use parts.find(p => p.id === "button").name for discovery. Availability depends on the host's bindings. No catalog-wide import of React components is required.
