# Edge labels

Edges show a center `label`, a `startLabel` near the source, and an `endLabel` near the target. Start and end labels slide along the edge until they clear their node. Labels of described edges are buttons with an info (or custom) icon, and every such button needs an accessible name.

## Sub-features

- `labels-center` renders each center label exactly once.
- `labels-ends-clear` keeps start and end labels from covering their source or target node.
- `labels-click-icon` gives described edges a clickable label with an icon (`on error` uses a custom warning icon).
- `labels-a11y` gives every clickable label button a non-empty accessible name.

## How to get to it (user POV)

- Open Pipeline or Shop and read the labels on the edges.
- Use a screen reader or the accessibility tree to reach the label buttons.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Center labels.** Open Pipeline and Shop. Run `sb.mjs run edge-labels`. `raw` and `rows` (Pipeline) and `submit`, `pay` and `publish` (Shop) each appear once.
- **End labels clear.** In Pipeline, `1` clears `transform`, `n` clears `store`, and `on error` clears `validate`. In Shop, `JWT` clears `auth`, `0..1` clears `checkout`, `*` clears `postgres`, and both `1` labels clear `cart` and `users`.
- **Accessible names.** Every `button` in `.react-flow__edgelabel-renderer` has text or an `aria-label`.
- **Proof.** Per-step screenshots and `result.json`. `final.aria.yaml` shows the label buttons as the accessibility tree sees them.

## Gotchas

- Shop has two `1` labels (`cart → checkout` start, `users → postgres` start). A strict single-element locator fails. Check every match.
- Known failure as of `71daab1`: `labels-a11y` fails on Pipeline. `fetch → cache` and the center of `validate → log` render icon-only buttons whose SVG is `aria-hidden`, so they have no accessible name. This is a real library bug, not a journey bug. Leave the check failing until the library names those buttons (for example `aria-label` from the description or endpoints).
