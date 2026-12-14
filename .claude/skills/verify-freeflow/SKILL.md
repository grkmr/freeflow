---
name: verify-freeflow
description: Launch the freeflow Storybook (the React Flow + ELK auto-layout component library), drive its stories in headless Chromium the way a user would, and capture screenshot, ARIA and JSON evidence. Use it to prove a change to src/ or stories/ works in the real rendered component, such as layout, edge routing, edge labels or the edge popover, not just that it typechecks.
---

# Verify freeflow

freeflow is a React library. Users touch it as a rendered `<FreeFlow>` graph. The repo shows that graph only through Storybook (`stories/*.stories.tsx`, one small focused graph per story), so Storybook is the surface you drive. The other surface is the published npm build (`pnpm build` into `dist/`). It has no UI, and `pnpm build` plus `pnpm typecheck` cover it.

Every command below runs from the repo root. One helper does everything:

```bash
node .claude/skills/verify-freeflow/scripts/sb.mjs <launch|doctor|run|cleanup> [--port N]
```

The port defaults to `6116` (or `$VERIFY_FREEFLOW_PORT`). The user's own `pnpm storybook` uses 6006, so the two never collide. To run two instances side by side, give each its own `--port`. State is kept per port.

## Launch

```bash
pnpm install --frozen-lockfile        # once per checkout or lockfile change
node .claude/skills/verify-freeflow/scripts/sb.mjs launch
```

`launch` starts `storybook dev -p 6116 --ci --exact-port` detached in its own session and writes `~/.cache/verify-freeflow/state/6116/instance.json` (session id, port, repo, git HEAD) plus `storybook.log`. It refuses a port that something else already holds. It waits for `/index.json` to list the stories, then runs `doctor`. Exit code 0 and every line `PASS` mean the instance is ready to drive. Storybook needs no data, seeds, env vars or auth. A first launch takes about 3 seconds, and the first story render compiles on demand, so expect the first journey step to be the slow one.

The Storybook dev server hot-reloads `src/` and `stories/`, so edits show up without relaunching. After `git checkout` to another commit, run `cleanup` and `launch` again, because `doctor` fails when HEAD differs from the launch commit.

## Doctor

```bash
node .claude/skills/verify-freeflow/scripts/sb.mjs doctor
```

Read-only. It checks the following:

- the instance file exists
- the launch session still has processes
- the process listening on the port belongs to that session
- repo and HEAD match the launch
- `index.json` lists the stories, including the probe story `layout-elk--down`
- Chromium resolves
- `layout-elk--down` renders and finishes ELK layout with no page errors

Run it first whenever anything looks off. If "port owned by us" fails, the port belongs to someone else. Do not drive it. Pick another `--port`.

## Drive

Journeys are scripted user paths in `journeys/<feature>.mjs`, one per file in `features/`. Run one, several, or all:

```bash
node .claude/skills/verify-freeflow/scripts/sb.mjs run edge-popover
node .claude/skills/verify-freeflow/scripts/sb.mjs run graph-rendering layout
node .claude/skills/verify-freeflow/scripts/sb.mjs run all --run-id my-change
```

Each prints `PASS`/`FAIL` per step and exits non-zero if any step fails or the page logs an error. To prove something new, add a journey file that exports `default async ({ page, port, out, step, expect })`. Wrap every user action in `step("what the user does: what they see", async () => …)`, so each action gets its own screenshot and result. Helpers live in `scripts/lib.mjs`: `storyUrl`, `managerUrl`, `waitForLayout`, `nodeBoxes`, `overlaps`, `boxOf`.

Stable handles, all from the real DOM:

| Thing                           | Handle                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A story, canvas only            | `http://127.0.0.1:6116/iframe.html?id=edges--clickable&viewMode=story`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| A story inside the Storybook UI | `http://127.0.0.1:6116/?path=/story/layout-elk--down`, canvas in `#storybook-preview-iframe`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Story ids                       | `layout-elk--{down,right,orthogonal,polyline,force,tree,inline-options}`, `layout-graphviz--{down,right,orthogonal,polyline,neato,circo}`, `layout-errors--{elk,graphviz,graphlay}`, `layout-loading--{overlay,empty}`, `layout-edge-options--{elk,graphviz,graphlay}{,-without}`, `layout-rank--{elk,graphviz,graphlay}-{without,ends}`, `layout-rank--graphviz-same`, `layout-graphlay--{down,right,diagonal,process-map,per-node-options}`, `nodes--{shapes,polygon-shapes,per-node-layout-options}`, `edges--{labels,markers,styles,self-loops,clickable}`, `scale--large-graph`, `canvas--{default,custom-controls}` |
| Layout controls                 | `#control-algorithm`, `#control-direction`, `#control-edgeRouting` (selects in the Controls tab of any Layout story)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| A node                          | `.react-flow__node[data-id="checkout"]`, where the id is the node label                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| An edge                         | `getByRole("group", { name: "Edge from checkout to payment" })`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Edge line, clickable width      | `path.react-flow__edge-interaction` inside the edge group                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Edge labels                     | `.react-flow__edgelabel-renderer`. Labels of edges that have a description are `<button>`s. The rest are plain text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Edge popover                    | `getByRole("dialog", { name: "checkout to payment" })`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Viewport controls               | buttons named `Zoom In`, `Zoom Out`, `Fit View`, `Toggle Interactivity`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

Wait with `waitForLayout(page)`, never a fixed sleep. ELK runs asynchronously after React Flow measures the nodes. Nodes first appear stacked at the origin, then jump into place.

## Evidence

Every run writes to `~/.cache/verify-freeflow/artifacts/<run-id>/<journey>/`:

- `NN.png`: a screenshot after each step, numbered in step order.
- `result.json`: each step's action, pass/fail and observed result, plus the URL and any page or console errors.
- `final.aria.yaml`: an ARIA snapshot of the final page.

Proof standards:

- Drive the real user path. Click labels, edge lines and canvas, use the keyboard, and pick layouts in the Controls panel. Do not set args through the URL or call React internals.
- Capture the action and the state that results. A screenshot of the final screen alone proves nothing.
- Assert geometry, not just presence. "The label exists" is weak, while "the label does not cover its node" or "parse is right of fetch after Splines (right)" are proof.
- No mocks. Nothing here crosses a network boundary. ELK runs in the page.
- Quote the `result.json` lines and the artifact path in your report.

## Compare edge paths

A refactor that must not move any edge needs a stronger check than screenshots. Record the SVG path of every edge in every story before and after the change, and compare the two files:

```bash
node .claude/skills/verify-freeflow/scripts/dump-paths.mjs /path/to/before.json
node .claude/skills/verify-freeflow/scripts/dump-paths.mjs /path/to/after.json
cmp /path/to/before.json /path/to/after.json
```

It skips stories tagged `no-layout`, which have no layout to compare: their layout fails on purpose or they have no nodes. Run it twice on the same code first. The two files must match, or the comparison proves nothing.

## Cleanup

```bash
node .claude/skills/verify-freeflow/scripts/sb.mjs cleanup
```

Signals every process in the session `launch` created, and only those. pnpm 12 gives its children separate process groups, so a group kill would orphan the server. It never kills by name. It removes `state/<port>/`, confirms the port is free, and leaves `artifacts/` alone. After a failed or aborted run, run `cleanup` anyway. To remove old evidence on purpose, delete `~/.cache/verify-freeflow/artifacts/<run-id>` yourself.

## Gotchas

- Playwright is not a direct dependency. `lib.mjs` loads it through `@vitest/browser-playwright`. When the playwright version expects a Chromium revision missing from `~/.cache/ms-playwright`, `lib.mjs` falls back to the newest cached `chromium_headless_shell-*`. If none exists, it prints the install command.
- `doctor`'s port-ownership and session checks read `/proc` and `ss`, so they work on Linux only.
- Every story sets `fitView`, so the graph is zoomed to fit and screen positions depend on that zoom. Compare nodes with each other, never with fixed coordinates.
- The feature map is in `features/README.md`. Read the matching feature file before proving a change. A proof that drives one entry point while the map lists others is incomplete.
