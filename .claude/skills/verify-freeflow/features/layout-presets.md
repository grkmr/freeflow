# Layout presets

A user switches the `layout` control in Storybook to pass different ELK `layoutOptions` to `<FreeFlow>`, and the graph re-lays out live: edge routing changes between splines, orthogonal and polyline, direction changes between down and right, and the algorithm changes to force or mrtree.

## Sub-features

- `preset-default` starts on `Splines (down)` with children below parents.
- `preset-routing` re-routes edges when routing changes, so `Orthogonal (down)` has no curve commands.
- `preset-direction` flows left to right under `Splines (right)` and `Orthogonal (right)`.
- `preset-algorithm` re-lays out with `Force (straight)` and `Tree (mrtree)` without overlaps.
- `preset-polyline` handles `Polyline (down)`. Not yet scripted.

## How to get to it (user POV)

- Open a story in the Storybook UI, open the Controls tab, and choose a value in the `layout` select.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.
- Drive through `managerUrl` (the full Storybook UI), not the bare iframe, because the control lives in the manager.

- **Default.** Open `/?path=/story/freeflow--pipeline`. Run `sb.mjs run layout-presets`. `#control-layout` reads `Splines (down)` and node `parse` sits below `fetch`.
- **Orthogonal.** Choose `Orthogonal (down)` in `#control-layout`. The `fetch` to `parse` edge path changes and contains no `C`/`Q` commands.
- **Direction.** Choose `Splines (right)`. Node `parse` sits right of `fetch`.
- **Algorithms.** Choose `Force (straight)`, then `Tree (mrtree)`. Each time nodes move and settle at 9 distinct positions.
- **Proof.** Per-step screenshots show the Controls panel value and the canvas together.

## Gotchas

- The canvas is inside `#storybook-preview-iframe`. Query it with `page.frameLocator("#storybook-preview-iframe")`.
- Splines and Orthogonal down keep almost the same node positions. Detect the change on the edge path, not the node boxes.
- Setting `&args=layout:…` in the URL skips the control. That is not the user path.
