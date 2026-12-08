# Graph rendering

A user who passes nodes and edges to `<FreeFlow>` sees them auto-laid out by ELK: nodes at distinct, non-overlapping positions, every edge drawn, round and rectangular nodes in their own shapes, and repeated self loops on one node drawn as separate loops.

## Sub-features

- `render-layout` lays out every node at a distinct position once ELK finishes.
- `render-no-overlap` keeps node boxes from overlapping.
- `render-edges` draws a non-empty path for every edge.
- `render-shapes` renders `round` (circle) and `rectangle` nodes with their own shapes.
- `render-custom-marker` ends an edge with a marker from `defineMarkers`.
- `render-self-loops` draws several self loops on one node as distinct loops.
- `render-scale` handles the generated 80-node and 180-node graphs.

## How to get to it (user POV)

- Open any story in the sidebar: FreeFlow, then Pipeline, Shop, Generated Large or Generated Huge.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Each story lays out.** Open each of the four stories. Run `sb.mjs run graph-rendering`. Node counts are Pipeline 9, Shop 28, Generated Large 80 and Generated Huge 180, all at distinct positions.
- **No overlaps.** No two `.react-flow__node` boxes intersect, checked in each story.
- **Edges drawn.** Edge counts are 13, 47, 108 and 237, and every `path.react-flow__edge-path` has a total length above 1px.
- **Shapes.** Pipeline shows 3 `.node-round` (fetch, log, notify) and 6 `.node-rectangle`.
- **Custom marker.** In Pipeline, the `fetch` to `log` edge path has `marker-end="url('#freeflow-custom-marker-openArrow')"`, and that marker's path is stroked in the edge color `rgb(177, 177, 183)`.
- **Self loops.** In Shop, `group "Edge from checkout to checkout"` matches 3 edges with 3 distinct path `d` values.
- **Proof.** Screenshots `01.png` onward, plus `result.json`, in the run's `graph-rendering/` folder.

## Gotchas

- Nodes first render stacked at the origin. Asserting before `waitForLayout` returns sees a pile of nodes, not a layout.
- `fitView` is off. Large graphs overflow the 1280×860 viewport by design, so screenshots show only part of them. Use node counts and geometry, not a screenshot, as the proof.
- Generated Huge takes a few seconds of ELK time on first load.
