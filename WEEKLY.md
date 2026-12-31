# Weekly UX and performance plan

Each Monday, pick one task that a person needs to finish. Review a real pain point and two relevant primary sources. On Tuesday prototype one reusable change. On Wednesday compare it to the current release. On Thursday verify keyboard, touch and slow-network behavior. On Friday publish a short decision with evidence, or revert the experiment.

| Week | Task and component | Acceptance test |
| --- | --- | --- |
| 1 | Open a menu, change a setting, return to work. Toolbar, popover and drawer. | Reach each action at 360 px and 200% zoom, restore focus on Escape, avoid clipping, keep a 44 CSS px touch target. Trace duplicate eager and deferred imports before changing the split. |
| 2 | Complete a form on a phone. Input, picker, validation and sticky submit. | Soft keyboard never hides focus, mistakes preserve input, double taps send one write. Verify on a physical device. |
| 3 | Browse 10,000 records on a tablet. Filters, table, cards and master/detail. | Rotate and preserve selection and scroll. Compare render time, long tasks and memory with and without virtualization. |
| 4 | Reorder and recover. Drag handle, keyboard move, undo and error recovery. | Scrolling stays usable. Provide move buttons. Restore position on rejection. Test touch, keyboard and reduced motion. |
| 5 | Open a site or dashboard on a constrained connection. Shell, fonts and images. | Compare cold HTML, JS, CSS, LCP and CLS. Verify a readable public page without JS and no prefetch with data saver. |
| 6 | Search and save in an authenticated app. Shared reads and server timing. | Record first request and repeated p50/p95. Inspect auth, queries, rendering and payload size. Verify tenant isolation, denial and logout. |

Repeat with the highest-impact unfinished problem. The UX reviewer owns task definitions, references, accessibility, measurements and design decisions. The implementation owner optimizes internals against the same fixture and records changes separately. Keep the public API and captured appearance stable unless the review explicitly calls for a change.

## Test matrix

- Phone 360 × 800 and 390 × 844, tablet 768 × 1024 and 1024 × 768, desktop 1440 × 900. Record real hardware separately from resized windows.
- Start with one public page, one shop and one dashboard. Repeat key states in light and dark and check long labels in English, Portuguese, Italian and Spanish.
- Run [the performance checks](PERFORMANCE.md). Compare identical builds, data, network and devices. Target LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 at field p75. Keep lab observations separate. Investigate any initial transfer budget breach or reproducible regression.
- Record baseline commit, candidate, route, state, viewport, input, fixture, cold and warm results, accessibility issues, decision and rollback. Treat missing measurements as unknown.
- First references for each cycle include [Web Vitals](https://web.dev/articles/vitals), [WAI patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) and [responsive design](https://web.dev/learn/design/).
