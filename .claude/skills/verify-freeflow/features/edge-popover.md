# Edge popover

Edges that carry a `description` are clickable. Clicking the edge's label or line, or pressing Enter on its focused label, opens a popover dialog beside the click with the edge's endpoints and description. Escape, a click outside, or panning the canvas closes it. Only one popover is open at a time.

## Sub-features

- `popover-label-click` opens from a clickable label button, positioned beside the click and focused.
- `popover-line-click` opens from a click on the edge line itself.
- `popover-keyboard` opens from Enter on a focused label, anchored to the label.
- `popover-escape` closes on Escape.
- `popover-outside` closes on a pointer-down outside the dialog.
- `popover-pan` closes when the canvas starts moving.
- `popover-single` keeps one popover, so opening another replaces it.
- `popover-plain-label` keeps labels of edges without a description as non-interactive text.

## How to get to it (user POV)

- Open Shop (or Pipeline), then click the `pay` or `publish` label, or click the line of a described edge.
- Tab to a label button and press Enter.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.
- Shop has described edges `checkout → payment` (label `pay`) and `orders → queue` (label `publish`). `cart → checkout` (label `submit`) has none.

- **Label click.** Click `button "pay"` in `.react-flow__edgelabel-renderer`. Run `sb.mjs run edge-popover`. `dialog "checkout to payment"` appears near the label, holds focus, and reads "Charges the card via the payment service."
- **Escape.** Press Escape. The dialog detaches.
- **Line click.** Click a point at 25% along `path.react-flow__edge-interaction` of `group "Edge from orders to queue"`. `dialog "orders to queue"` opens with the OrderCreated description.
- **Single popover.** With that open, click `pay`. Exactly one dialog remains, `checkout to payment`.
- **Outside click.** Click an empty canvas point. The dialog detaches.
- **Pan.** Reopen, then drag the canvas 120px. The dialog detaches.
- **Keyboard.** Focus `button "pay"`, press Enter. The dialog opens next to the label.
- **Plain label.** `submit` exists as text and there is no `button "submit"`.
- **Proof.** Screenshots of each open and closed state, plus `result.json`.

## Gotchas

- The empty canvas point is computed from live node boxes and label buttons. A hard-coded coordinate lands on a node after any layout change.
- The keyboard step uses `locator.focus()` instead of tabbing through every edge. The Enter press is still real input.
- After a pan the viewport has moved. Wait for layout before reading geometry again.
- Pipeline's described edges `fetch → cache` and `validate → log` have icon-only center buttons with no accessible name (see [Edge labels](./edge-labels.md)). Reach those through the line click, not by button name.
