# Graphlay

A user sets `layoutEngine="graphlay"` on `<FreeFlow>` and passes graphlay options as `layoutOptions`, with nested fields joined by dots and `preset` picking the preset. Layers run top to bottom by default or left to right, edges are orthogonal or diagonal, every preset lays out without overlaps, center labels sit on their edge, edges end on circle and polygon outlines, and a node's own options such as `rank` are respected.

## Sub-features

- `graphlay-down` lays layers out top to bottom with axis-aligned edges by default.
- `graphlay-label` centers a center label on its edge, at graphlay's label anchor.
- `graphlay-outlines` ends edges on diamond and circle outlines, not on their boxes.
- `graphlay-right` flows left to right with `direction: "leftright"`.
- `graphlay-diagonal` draws some diagonal segments with `"routing.style": "diagonal"`.
- `graphlay-presets` lays out with the `process_map` preset without overlaps.
- `graphlay-node-options` applies a node's own `layoutOptions`, such as `rank: "last"`.

## How to get to it (user POV)

- Open Layout, then Graphlay, then Down, Right, Diagonal, Process Map or Per Node Options.
- In the Graphlay stories, change `preset`, `direction` or `routing` in the Controls tab.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.
- The Graphlay stories share one graph: the Layout graph plus labels and a `retry` edge from store back to fetch. fetch and notify are circles, validate is a diamond. Per Node Options uses the request, auth, handler, audit and response graph.

- **Geometry.** Run `sb.mjs run graphlay`. In each story no two nodes overlap.
- **Direction.** `parse` sits below `fetch` in layout-graphlay--down and right of it in layout-graphlay--right. Down has only axis-aligned segments, Diagonal has some diagonal ones.
- **Label and outlines.** In layout-graphlay--down, the `raw` label is within 2px of its edge, and edges end on the validate diamond and the fetch circle.
- **Node options.** In layout-graphlay--per-node-options, `audit` shares the last layer with `response`.
- **Proof.** Per-step screenshots, plus `result.json`.

## Gotchas

- The WASM module loads on the first graphlay layout, so the first story is slower.
- Diagonal routes can carry coordinates like `4.04e-15`. `parsePath` reads exponents.
- graphlay ignores a node's ELK or Graphviz options, and the other engines ignore its graphlay options.
