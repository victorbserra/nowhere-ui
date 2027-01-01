# Interactive combos (experimental)

These 26 local examples are independent of the five project recipes. In the Playground, build a project and open **Framework → Interactive combos**. Change a factor, switch to the lab, save two scenarios and replay them. Reset clears the current session. Closing the panel unmounts it. Use the downloaded combo.json to resume through the SDK.

```sh
node composer/cli.mjs combos
node composer/cli.mjs run-combo simulator --language pt --json
node composer/cli.mjs run-combo lab combo.json --json
```

Import from **nowhere-ui/combos** in this source checkout. Create one store per user and surface. The SDK does not request credentials, evaluate expressions, or send events.

```js
import { createCombo } from "nowhere-ui/combos";
const session = createCombo({
  id: "simulator", language: "en",
  state: { rows: [{label: "Time", value: 15}] }
});
const stop = session.subscribe(() => console.log(session.getSnapshot().screen));
session.dispatch("factor-up");
session.switchTo("lab");
session.dispatch("capture");
stop();
```

## Hosts and agents

Use find_combos for discovery. For interactive IDs get_combo returns a snapshot. Call run_combo over MCP or POST /v1/run_combo with {"id":"simulator"} and then with {"id":"simulator","action":"factor-up","state":{"factor":2}}. Send back the full returned state to retain edits. Use the action ID from a button and the string fields keyed by input IDs. Unknown commands fail. Call the local store for frequent input instead of calling a model.

For an Iterador surface, retain the store in the trusted host. Render screen.blocks as text, table, bar-chart, input or button. Wire buttons to dispatch(actionId, fields). Re-render on subscribe. Pass only approved summaries to the agent. Never treat returned state as permissions, scores for rewards or verified records. Access control, persistence, concurrent edits and network effects belong to the host.

The app result is a portable snapshot for export_application. Portable exports provide action hooks and a snapshot, **not a bundled live reducer**. React, Vue and React Native hosts can consume the JS store. Kotlin and Swift hosts can call run_combo through their own trusted transport. Drag gestures and coordinate previews are Playground enhancements. Keyboard commands are portable.

## Scope

| IDs | Example behavior |
| --- | --- |
| simulator, comparator, lab, replay | Multiply a row sum, save numeric outcomes, compare deltas and step through a shared history |
| decision, quiz, tutor, training, game | Binary branches, adaptive steps, arithmetic feedback, recent training results and scores |
| builder, board, media | Add and reorder labeled rows, mark items, arrange clip durations without playing or editing media |
| surface, map | Position objects on a normalized 2D plane and select points. No 3D renderer or map tiles |
| timeline, explorer, spreadsheet | Linear projections, threshold filters and editable values with sum and average |
| flow, investigation | Directed connections and notes, without executing external jobs |
| rules, strategy, operations | Invert thresholds, compare resulting totals and update observations |
| configurator, optimizer | Choose options or maximize their total within a budget by exhaustive search |
| document, report | Plain notes and a data chart |

Keep examples small. One to eight rows, up to twelve links, twenty numeric snapshots, 360 characters per note. The same history is shared across modes. Use independent sessions when units or purposes differ. These examples do not provide real-time multi-user sync, a spreadsheet formula language or external integrations.

## A2UI binding

Use bindParts(factory, comboSlots({ estimate: session }, render)) with bindParts from nowhere-ui/a2ui and comboSlots from nowhere-ui/combos. Register the returned card once. The renderer receives the store and slot name. Subscribe to the store inside the rendered view. The agent selects the estimate slot. It cannot supply callbacks or executable logic. Use a separate store for each independent surface and unsubscribe on disposal.
