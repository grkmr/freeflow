# Graph rendering

A user who passes nodes and edges to `<FreeFlow>` sees them laid out by ELK and fitted to the view. Nodes sit at distinct, non-overlapping positions, every edge is drawn, round and rectangular nodes keep their shapes, several self loops on one node are drawn apart, and markers (built-in `EDGE_MARKERS` or custom shapes) sit on the edge ends they were given, in the edge's color.

## Sub-features

- `render-layout` lays out every node at a distinct, non-overlapping position once ELK finishes.
- `render-edges` draws a non-empty path for every edge.
- `render-fit-view` fits the laid-out graph to the viewport when `fitView` is set.
- `render-shapes` renders `round` (circle) and `rectangle` nodes with their own shapes.
- `render-polygon-shapes` ends every edge of a diamond, triangle or hexagon node on its outline.
- `render-self-loops` draws several self loops on one node as distinct loops.
- `render-markers` gives every marker end its own `<marker>`, drawn in its edge's stroke color: `EDGE_MARKERS` arrow, arrowClosed, circle, diamond and bar, and a custom shape.
- `render-scale` handles the 180-node generated graph.
- `render-first-layout` keeps the nodes hidden until the first layout lands, so they never show piled at the origin.

## How to get to it (user POV)

- Open any story in the sidebar. Each story focuses on one part of the graph: Nodes, then Shapes. Edges, then Markers or Self Loops. Scale, then Large Graph.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Each story lays out.** Run `sb.mjs run graph-rendering`. Node and edge counts are layout-elk--down 8/9, nodes--shapes 4/4, edges--labels 4/3, edges--markers 9/8, edges--styles 6/5, edges--self-loops 2/5, edges--clickable 6/5 and scale--large-graph 180/237. No two node boxes intersect, and every `path.react-flow__edge-path` is longer than 1px.
- **Fit view.** In edges--clickable every node box lies inside the 1280×860 viewport, and the graph spans more than half its width.
- **Shapes.** nodes--shapes shows 2 `.node-round` (client, cache) and 2 `.node-rectangle` (api, db).
- **Polygon shapes.** nodes--polygon-shapes lays out 9 nodes and 12 edges. Each of the 14 edge ends at `diamond`, `triangle` or `hexagon` lies within 1 flow pixel of the shape's outline, computed from the node's transform and size. Some ends lie inside the bounding box, which proves the clipping moved them.
- **Self loops.** In edges--self-loops, `group "Edge from queue to queue"` matches 3 edges with 3 distinct path `d` values.
- **Markers.** In edges--markers, the `marker-end` of `arrow`, `arrowClosed`, `circle`, `diamond` and `custom`, the `marker-start` of `bar`, and both ends of `red` each point to their own `<marker>`. All have computed color `rgb(177, 177, 183)`, except both ends of `red`, which are `rgb(225, 29, 72)`, and the end of `blue`, a red edge whose diamond sets `color` to `rgb(37, 99, 235)`. The `custom` and `red` end markers draw the same shape.
- **First layout.** Run `sb.mjs run first-layout`. In layout-elk--down, layout-graphviz--down and layout-graphlay--down, no recorded animation frame shows the viewport while nodes share a position, and the final frame is visible.
- **Proof.** Screenshots `01.png` onward, plus `result.json`, in the run's `graph-rendering/` folder.

## Gotchas

- Nodes first render stacked at the origin with the viewport hidden. Assert only after `waitForLayout` returns.
- Every story wrapper sets `fitView`, so screen positions depend on zoom. Compare nodes with each other, never with fixed coordinates.
- scale--large-graph takes a few seconds of ELK time on first load.
