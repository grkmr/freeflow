# freeflow verification map

This directory is the maintained source for verifying the user-facing behavior of the `<FreeFlow>` component through its Storybook stories. Read this index before driving, then use the matching feature file as the recipe. Each feature file has a matching script in `../journeys/<feature>.mjs`.

## Baseline preconditions

- `pnpm install --frozen-lockfile` has run in this checkout.
- `node .claude/skills/verify-freeflow/scripts/sb.mjs launch` exited 0, and `doctor` reports every line `PASS` on the port you drive (default `6116`).
- Never drive an instance whose `doctor` reports "port owned by us" as `FAIL`.

## Driving conventions

- Start every journey from a fresh page load of the story. Stories keep no state between loads.
- Prefer ARIA roles and names (`group "Edge from A to B"`, `dialog "A to B"`, `button "pay"`) and `data-id` on nodes over CSS classes or coordinates. Use coordinates only for points computed from the live geometry, such as a point on an edge path or an empty spot on the canvas.
- Wait for `waitForLayout`, never a fixed sleep.
- Run journeys through `sb.mjs run <feature>`.

## Proof and skip reporting

- Report the run id, the artifact directory, and the `result.json` step lines.
- A UI proof includes the per-step screenshots and the final ARIA snapshot.
- Report an unreachable entry point with the attempted step and the unmet precondition. Never count it as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior, then exactly four H2 sections: `Sub-features`, `How to get to it (user POV)`, `Driving it with sb.mjs`, `Gotchas`.

## Features

- [Graph rendering](./graph-rendering.md) covers ELK auto-layout, node shapes, edge drawing and self loops across all four stories.
- [Layout presets](./layout-presets.md) covers switching ELK algorithm, direction and edge routing from the Storybook Controls panel.
- [Edge popover](./edge-popover.md) covers opening an edge's description from its label, its line or the keyboard, and closing it by Escape, outside click or pan.
- [Edge labels](./edge-labels.md) covers center, start and end labels, their placement clear of nodes, and their accessible names.

## Not yet mapped

- `fitView` / `fitViewOptions` after layout. No story passes `fitView`, so there is no user path to it in Storybook yet.
- Viewport controls (`Zoom In`, `Zoom Out`, `Fit View`, `Toggle Interactivity`). These come from React Flow itself, not freeflow.
