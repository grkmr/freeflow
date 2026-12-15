# Edge popover

Edges with an `onClick` are clickable. In the stories, clicking an edge's label or line, or pressing Enter on its focused label, opens a popover dialog beside it with the endpoints and the edge's description. Escape, an outside click, or panning closes it, and only one is open at a time. `clickIcon` changes the label icon, and `null` hides it.

## Sub-features

- `popover-label-click` opens from a clickable label, beside it and focused.
- `popover-line-click` opens from a click on the edge line, including icon-only edges.
- `popover-keyboard` opens from Enter on a focused label, anchored to it.
- `popover-escape`, `popover-outside` and `popover-pan` close it.
- `popover-single` keeps one popover, so opening another replaces it.
- `popover-click-icon` opens from a start label with a custom icon, and from a label whose icon is hidden with `clickIcon: null`.
- `popover-plain-label` leaves labels of edges without `onClick` as plain text.

## How to get to it (user POV)

- Open Edges, then Clickable. Click `pay`, `on risk` or `book`, or click the line from checkout to receipt.
- Tab to a label button and press Enter.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.
- edges--clickable has these edges:
  - `checkout → payment`, label `pay`
  - `checkout → receipt`, icon only
  - `payment → fraud`, start label `on risk` with a warning icon
  - `payment → ledger`, label `book`, no icon
  - `checkout → orders`, label `submit`, not clickable

- **Label click.** Run `sb.mjs run edge-popover`. Clicking `button "pay"` opens `dialog "checkout to payment"` with "Charges the card via the payment service." next to the label and focused.
- **Escape.** Escape detaches it.
- **Line click.** Clicking 20% along `path.react-flow__edge-interaction` of `group "Edge from checkout to receipt"` opens `dialog "checkout to receipt"`.
- **Single.** Clicking `book` while that is open leaves exactly one dialog, `dialog "payment to ledger"`.
- **Outside and pan.** An empty-canvas click closes it, and so does a 120px canvas drag.
- **Keyboard.** Focusing `pay` and pressing Enter opens it next to the label.
- **Click icons.** `button "on risk"` opens `dialog "payment to fraud"`. `button "book"` contains no `svg` and opens `dialog "payment to ledger"`.
- **Plain label.** `submit` is text and there is no `button "submit"`.

## Gotchas

- The empty canvas point is computed from live node boxes and labels. Fixed coordinates break whenever fitView zooms differently.
- The keyboard step uses `locator.focus()` instead of tabbing. The Enter press is still real input.
- The `checkout → receipt` label button has no accessible name (see [Edge labels](./edge-labels.md)), so reach it through the line, not by role and name.
- The `checkout to receipt` popover opens over the `pay` and `submit` labels. A click on them is caught by the dialog, so the second-popover step clicks `book`, which stays clear.
