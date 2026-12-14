# Layout errors

A user passes options an engine rejects. FreeFlow catches the failed layout and passes the error to `onLayoutError`, or logs it with `console.error` when there is none. The error does not escape as an uncaught page error.

## Sub-features

- `layout-errors-elk` reports an unknown `elk.algorithm`.
- `layout-errors-graphviz` reports an unknown Graphviz `layout`.
- `layout-errors-graphlay` reports a graphlay limit, `limits.max_nodes` below the node count.

## How to get to it (user POV)

- Open Layout, then Errors, then Elk, Graphviz or Graphlay. The error message shows as an alert above the graph.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Errors.** Run `sb.mjs run layout-errors`. Each story shows a `role="alert"` with the engine's message, and the page logs no uncaught error.
- **Proof.** Per-step screenshots, plus `result.json`.

## Gotchas

- Graphviz only says `Layout was not done`. It does not name the bad option.
- Without `onLayoutError` the error goes to `console.error`, which the journey runner counts as a page error.
