# Canvas

A user who passes no children to `<FreeFlow>` gets React Flow's dotted background and the default controls panel. A user who passes children gets exactly those children instead, for example their own `<Controls>` with extra buttons, or `null` for a bare canvas.

## Sub-features

- `canvas-defaults` renders one background and one controls panel with `Fit View` when no children are given.
- `canvas-custom-controls` renders the user's `<Controls>` with its own `ControlButton`, and no default background.
- `canvas-bare` renders no background and no controls when children is `null`.

## How to get to it (user POV)

- Layout, then Down shows the defaults. Canvas, then Custom Controls, and Canvas, then Bare, show the two kinds of custom children.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Defaults.** Run `sb.mjs run canvas`. layout--down has one `.react-flow__background`, one `.react-flow__controls` and one button named `Fit View`.
- **Custom controls.** canvas--custom-controls has one controls panel, a button named `Download`, no `Toggle Interactivity` button, no background and 3 edges.
- **Bare.** canvas--bare has no controls panel, no background and 3 edges.
- **Proof.** Screenshots `01.png` onward, plus `result.json`, in the run's `canvas/` folder.

## Gotchas

- `children={undefined}` and leaving children out both give the defaults. Only an explicit value, `null` included, replaces them.
