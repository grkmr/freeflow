# Ranks

A user pins a node to the first or last layer with the engine's own node option in `layoutOptions`. ELK and graphlay read those options themselves. For Graphviz, FreeFlow turns a node's `rank` option into a subgraph `{ rank=…; … }`, with all nodes of one `rank` value in one subgraph. A value like `same:1` names a group. The part before `:` is the Graphviz rank.

## Sub-features

- `rank-ends` puts a node in the first layer and another in the last, in ELK (`layerConstraint`), Graphviz (`rank: "min"` and `"max"`) and graphlay (`rank: "first"` and `"last"`).
- `rank-same-graphviz` puts the nodes with `rank: "same:1"` in one rank.

## How to get to it (user POV)

- Open Layout, then Rank. The graph is `a→b→d`, `c→d`, `a→e`. Ends pins `c` first and `e` last. Same gives `d` and `e` the option `rank: "same:1"`. Without sets nothing.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Ranks.** Run `sb.mjs run rank`. Without options, `c` and `e` sit in layer 1. With Ends, `c` is in layer 0 with `a` and `e` in layer 2 with `d`, in all three engines. With Graphviz Same, `e` moves to layer 2.
- **Proof.** Per-step screenshots, plus `result.json`.

## Gotchas

- Only the Graphviz steps depend on FreeFlow code. ELK and graphlay read their node options as they are, so their steps pass on `main` too.
- Graphviz's `rank=source` and `rank=sink` keep a node alone on its rank. `min` and `max` let other nodes share it.
