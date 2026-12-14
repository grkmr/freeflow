# Layout loading

A user passes `onLayoutLoading` to `<FreeFlow>` to show their own loading state. It is called with `true` from mount and whenever a new layout starts, and with `false` once that layout is done or has failed. A graph without nodes reports `false`.

## Sub-features

- `layout-loading-first` reports `true` until the first layout lands, then `false`. An overlay driven by it covers every frame in which the nodes are still piled at the origin.
- `layout-loading-relayout` reports `true` and then `false` again when a node is added.
- `layout-loading-empty` reports only `false` for a graph without nodes.

## How to get to it (user POV)

- Open Layout, then Loading, then Overlay or Empty. The calls so far show next to the Add node button.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Loading.** Run `sb.mjs run layout-loading`. In layout-loading--overlay the calls read `true false`, and no frame with piled nodes lacks the overlay. After Add node they read `true false true false` with 5 nodes laid out. In layout-loading--empty they read `false`.
- **Proof.** Per-step screenshots, plus `result.json`.

## Gotchas

- The Overlay story uses Graphviz, whose WASM module loads on first use, so the first layout takes long enough to see the overlay.
- Layout/Loading/Empty is tagged `no-layout`, so `dump-paths.mjs` skips it.
