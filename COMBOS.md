# Interactive combos (experimental)

These 26 local examples are independent of the five project recipes. In the Playground, build a project and open **Framework → Interactive combos**. Change a factor, switch to the lab, save two scenarios and replay them. Reset clears the current session. Closing the section pauses it. Closing the Framework menu disposes the session. Use the downloaded combo.json to resume through the SDK, or export portable.json again.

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

The app result carries the validated initial combo alongside its portable screen. Pass the complete app to export_application or use **nowhere-ui app html ./out --spec portable.json**. Exporting just screen creates a static reference. The five web targets mount a local DOM renderer. Expo, Android and iOS embed the same local HTML in a WebView. This path requires JavaScript. The original mobile screen sources remain as references. This is not a native port of the live engine.

Use mountCombo from nowhere-ui/widget with an empty element, combo.json and optional {onChange, room, connect}. Call destroy() when unmounting. Without room no data is shared. With an explicit room, board rows and selection are replicated over BroadcastChannel to participating tabs on the same origin. Only share test data in the public Playground. Updates use a logical clock and writer ID for last-write-wins ordering. For other devices supply connect(room), a trusted host channel implementing postMessage, onmessage and close. Authenticate peers and enforce room access on your server. Concurrent edits do not merge. There is no durable storage or built-in sync server.

Run npm run build:combos after changing the widget or its engine, then rebuild the Playground. The generated bundle includes the Zod MIT notice.

## Scope

| IDs | Example behavior |
| --- | --- |
| simulator, comparator, lab, replay | Multiply a row sum, save numeric outcomes, compare deltas and step through a shared history |
| decision, quiz, tutor, training, game | Binary branches, adaptive steps, arithmetic feedback, recent training results and scores |
| builder, board, media | Add and reorder labeled rows, mark items, arrange clip durations with local audio/video preview and timed clip recording on browsers supporting captureStream and MediaRecorder |
| surface, map | Move points, project XYZ coordinates with an orbit control, animate simple collisions and select points on a planar map. No geographical tiles or mesh import |
| timeline, explorer, spreadsheet | Linear projections, threshold filters and editable values with sum and average |
| flow, investigation | Directed connections and notes, without executing external jobs |
| rules, strategy, operations | Invert thresholds, compare resulting totals and update observations |
| configurator, optimizer | Choose options or maximize their total within a budget by exhaustive search |
| document, report | Plain notes and a data chart |

Keep examples small. One to eight rows, up to twelve links, twenty numeric snapshots, 360 characters per note. The same history is shared across modes. Use independent sessions when units or purposes differ. The spreadsheet supports sum and mean. The timer is a local practice aid. Do not trust client-side scores.

## A2UI binding

Use bindParts(factory, comboSlots({ estimate: session }, render)) with bindParts from nowhere-ui/a2ui and comboSlots from nowhere-ui/combos. Register the returned card once. The renderer receives the store and slot name. Subscribe to the store inside the rendered view. The agent selects the estimate slot. It cannot supply callbacks or executable logic. Use a separate store for each independent surface and unsubscribe on disposal.
