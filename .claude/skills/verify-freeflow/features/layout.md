# Layout

A user passes ELK `layoutOptions` to `<FreeFlow>` (and optionally per node) and the graph lays out accordingly. Layered layouts flow down or right, edges route as splines, orthogonal lines or polylines, force and mrtree algorithms work, changing options re-lays out live, and a node's own options such as a layer constraint are respected.

## Sub-features

- `layout-down` lays layered graphs out top to bottom with curved (spline) edges by default.
- `layout-right` makes them flow left to right when `elk.direction` is `RIGHT`.
- `layout-orthogonal` routes every edge segment horizontally or vertically.
- `layout-polyline` routes edges as straight segments, some diagonal.
- `layout-algorithms` lays out with `force` and `mrtree` without overlaps.
- `layout-live` re-lays out when options change, here through the Controls panel.
- `layout-inline-options` keeps inline `layoutOptions` from starting a new layout on every render, so a panned view stays put.
- `layout-node-options` applies a node's own `layoutOptions`, such as `layerConstraint: LAST`.

## How to get to it (user POV)

- Open Layout, then Down, Right, Orthogonal, Polyline, Force or Tree.
- In any Layout story, change `algorithm`, `direction` or `edgeRouting` in the Controls tab.
- Open Nodes, then Per Node Layout Options.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.
- The Layout stories share one graph: fetch, parse, cache, validate, enrich, transform, store and notify.

- **Down.** Run `sb.mjs run layout`. In layout-elk--down, `parse` sits below `fetch` and at least one edge path has a `C` command.
- **Right.** In layout-elk--right, `parse` sits right of `fetch`.
- **Orthogonal.** In layout-elk--orthogonal no edge path has `C`/`Q`, and every segment between consecutive path points is axis-aligned.
- **Polyline.** In layout-elk--polyline no edge path has `C`/`Q`, and at least one segment is diagonal.
- **Algorithms.** layout-elk--force and layout-elk--tree each settle 8 nodes at distinct positions.
- **Live.** Open `/?path=/story/layout-elk--down` and choose `RIGHT` in `#control-direction`. `parse` moves right of `fetch` in `#storybook-preview-iframe`.
- **Node options.** In nodes--per-node-layout-options, `audit` has the same y as `response` and sits below `handler`, which sits below `auth`.
- **Inline options.** Run `sb.mjs run inline-options`. In layout-elk--inline-options, pan the canvas and click Re-render twice. The viewport transform does not change.
- **Proof.** Per-step screenshots, plus `result.json`.

## Gotchas

- A passed `layoutOptions` replaces FreeFlow's defaults entirely. The Layout stories pass only algorithm, direction and routing, so their spacing differs from the default layout.
- `elk.direction` and `elk.edgeRouting` only affect `layered`. With `force` or `mrtree` the other controls change nothing.
- The Controls panel lives in the manager, and the canvas is in `#storybook-preview-iframe`. Query it with `page.frameLocator("#storybook-preview-iframe")`.
