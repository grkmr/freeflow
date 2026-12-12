# Graph rendering

A user who passes nodes and edges to `<FreeFlow>` sees them laid out by ELK and fitted to the view. Nodes sit at distinct, non-overlapping positions, every edge is drawn, round and rectangular nodes keep their shapes, several self loops on one node are drawn apart, and markers (built-in or from `defineMarkers`) sit on the edge ends they were given.

## Sub-features

- `render-layout` lays out every node at a distinct, non-overlapping position once ELK finishes.
- `render-edges` draws a non-empty path for every edge.
- `render-fit-view` fits the laid-out graph to the viewport when `fitView` is set.
- `render-shapes` renders `round` (circle) and `rectangle` nodes with their own shapes.
- `render-self-loops` draws several self loops on one node as distinct loops.
- `render-markers` puts `EDGE_MARKERS` circle, diamond and bar on the right edge ends.
- `render-custom-marker` ends an edge with a marker from `defineMarkers`, drawn in the edge color.
- `render-colored-markers` draws a marker given as `{ type, color }` in that color, and defines one marker per pair.
- `render-scale` handles the 180-node generated graph.

## How to get to it (user POV)

- Open any story in the sidebar. Each story focuses on one part of the graph: Nodes, then Shapes. Edges, then Markers or Self Loops. Scale, then Large Graph.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Each story lays out.** Run `sb.mjs run graph-rendering`. Node and edge counts are layout--down 8/9, nodes--shapes 4/4, edges--labels 4/3, edges--markers 7/6, edges--styles 5/4, edges--self-loops 2/5, edges--clickable 6/5 edges--colored-markers 5/4 and scale--large-graph 180/237. No two node boxes intersect, and every `path.react-flow__edge-path` is longer than 1px.
- **Fit view.** In edges--clickable every node box lies inside the 1280×860 viewport, and the graph spans more than half its width.
- **Shapes.** nodes--shapes shows 2 `.node-round` (client, cache) and 2 `.node-rectangle` (api, db).
- **Self loops.** In edges--self-loops, `group "Edge from queue to queue"` matches 3 edges with 3 distinct path `d` values.
- **Built-in markers.** In edges--markers, `source` to `circle` and `source` to `diamond` have `marker-end="url('#freeflow-marker-circle')"` and `url('#freeflow-marker-diamond')`, and `source` to `bar` has `marker-start="url('#freeflow-marker-bar')"`.
- **Custom marker.** `source` to `custom` has `marker-end="url('#freeflow-custom-marker-openArrow')"`. That `<marker>` is defined once, and its path is stroked `rgb(177, 177, 183)`.
- **Colored markers.** In edges--colored-markers, the red diamonds to `diamond` and `again` share one `<marker>` whose path fill is `rgb(225, 29, 72)`. The blue custom marker to `custom` is stroked `rgb(37, 99, 235)`. The uncolored diamond to `plain` uses a different marker, filled `rgb(177, 177, 183)`.
- **Proof.** Screenshots `01.png` onward, plus `result.json`, in the run's `graph-rendering/` folder.

## Gotchas

- Nodes first render stacked at the origin. Assert only after `waitForLayout` returns.
- Every story wrapper sets `fitView`, so screen positions depend on zoom. Compare nodes with each other, never with fixed coordinates.
- scale--large-graph takes a few seconds of ELK time on first load.
