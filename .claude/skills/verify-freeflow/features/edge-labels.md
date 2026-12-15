# Edge labels

Edges show a center `label`, a `startLabel` near the source and an `endLabel` near the target. No label covers a node. Labels of clickable edges are buttons with an icon, and each needs an accessible name.

## Sub-features

- `labels-center` renders each center label exactly once.
- `labels-ends` renders start and end labels.
- `labels-clear` keeps every label off every node.
- `labels-a11y` gives every clickable label button a non-empty accessible name.
- `labels-fill` fills a text center label with its edge's `style.stroke`, with white text.
- `labels-selected` keeps a selected edge's labels above its line. React Flow lifts a selected edge to `z-index: 1000`, and its labels follow. Run `sb.mjs run selected-edge-labels`: after a click on an edge's line, the element at each label's center is the label itself.

## How to get to it (user POV)

- Open Edges, then Labels, for center, start and end labels.
- Open Edges, then Clickable, for clickable labels and icons.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Center labels.** Run `sb.mjs run edge-labels`. edges--labels shows `places` and `contains` once each. edges--clickable shows `pay`, `submit` and `book` once each.
- **End labels.** edges--labels shows `1`, `*` and `0..1`. edges--clickable shows `on risk`.
- **Clear of nodes.** In both stories no child of `.react-flow__edgelabel-renderer` intersects any node box.
- **Accessible names.** Every `button` in `.react-flow__edgelabel-renderer` has text or an `aria-label`.
- **Fill.** In edges--styles, `colored` has background `rgb(225, 29, 72)` and text `rgb(255, 255, 255)`. `dashed` (no stroke color) and `rich` (an `<em>`, not text) keep the white background.
- **Proof.** Per-step screenshots, plus `result.json` and `final.aria.yaml`.

## Gotchas

- edges--labels has two `1` labels (customer to order, order to invoice). Match by text with `count()`, not a strict single locator.
- Known failure as of this commit: `labels-a11y` fails on edges--clickable. The icon-only `checkout → receipt` label and the warning-icon center of `payment → fraud` are buttons whose SVG is `aria-hidden`, so they have no accessible name. This is a real library bug, not a journey bug. Leave the check failing until the library names those buttons.
