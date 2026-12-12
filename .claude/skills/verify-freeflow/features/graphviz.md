# Graphviz

A user sets `layoutEngine="graphviz"` on `<FreeFlow>` and passes Graphviz graph attributes as `layoutOptions`, with `layout` picking the Graphviz engine. Nodes are placed without overlaps, edges start and end on node outlines (circles included), and labels sit on their edges. `dot` makes room for labels, so they do not overlap each other.

## Sub-features

- `graphviz-dot` lays the graph out top to bottom (`rankdir` `TB`) or left to right (`LR`) with spline, orthogonal or polyline edges.
- `graphviz-engines` lays it out with `neato` and `circo`.
- `graphviz-labels` places center, start and end labels on their edges, including a self loop's label.
- `graphviz-live` re-lays out when options change, here through the Controls panel.

## How to get to it (user POV)

- Open Graphviz, then Down, Right, Orthogonal, Polyline, Neato or Circo.
- In any Graphviz story, change `layout`, `rankdir` or `splines` in the Controls tab.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.
- The Graphviz stories share one graph: the Layout graph plus labels and a `retry` self loop on validate. fetch and notify are circles.

- **Geometry.** Run `sb.mjs run graphviz`. In each story no two nodes overlap, every edge starts and ends within 2px of its node's outline, and every label's center is within 2px of an edge.
- **Direction.** `parse` sits below `fetch` in layout-graphviz--down, layout-graphviz--orthogonal and layout-graphviz--polyline, and right of `fetch` in layout-graphviz--right.
- **Labels apart.** In the `dot` stories no two labels overlap.
- **Regression.** layout-elk--down and edges--labels (ELK) pass the same checks.
- **Live.** Open `/?path=/story/layout-graphviz--down` and choose `LR` in `#control-rankdir`. `parse` moves right of `fetch`.
- **Proof.** Per-step screenshots, plus `result.json`.

## Gotchas

- The WASM module loads on the first Graphviz layout, so the first story is slower.
- `neato` and `circo` leave no room for labels, so labels there can overlap. The journey only reports it.
- `rankdir` only affects `dot`.
