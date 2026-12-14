# Edge layout options

A user gives an edge `layoutOptions`, and the engine that lays the graph out applies them to that edge: ELK edge options, Graphviz edge attributes, or graphlay edge fields.

## Sub-features

- `edge-options-elk` applies `elk.layered.priority.direction` on `x→y`, so ELK breaks the `x`/`y` cycle the other way and `x` ends up on top.
- `edge-options-graphviz` applies `constraint: "false"` on `x→y`, so only `y→x` ranks the nodes and `y` ends up on top.
- `edge-options-graphlay` applies `reverse_for_ranking: "true"` on `x→y`, so `y` ends up on top.

## How to get to it (user POV)

- Open Layout, then Edge Options, then Elk, Graphviz or Graphlay, each with a Without twin that leaves the options out.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.
- Each story is the two-node cycle `x→y`, `y→x`.

- **Options.** Run `sb.mjs run edge-layout-options`. For each engine, the Without story and the story with options put different nodes on top: ELK `y` then `x`, Graphviz and graphlay `x` then `y`.
- **Proof.** Per-step screenshots, plus `result.json`.

## Gotchas

- Without options, ELK already puts `y` on top and the other engines put `x` on top, so the option goes on `x→y` everywhere but flips ELK the other way.
