# Canvas

`<FreeFlow>` renders no background and no controls by itself. A user adds them as children, for example React Flow's `<Background />` and their own `<Controls>` with extra buttons.

## Sub-features

- `canvas-default` renders no background and no controls when no children are given.
- `canvas-custom-controls` renders the user's `<Controls>` with its own `ControlButton`.

## How to get to it (user POV)

- Canvas, then Default, and Canvas, then Custom Controls. Every other story passes `<Background />` and `<Controls />` through the `Flow` wrapper in `stories/flow.tsx`.

## Driving it with sb.mjs

Preconditions:

- Baseline preconditions from the README hold.

- **Default.** Run `sb.mjs run canvas`. canvas--default has no `.react-flow__controls`, no `.react-flow__background` and 3 edges.
- **Custom controls.** canvas--custom-controls has one controls panel, a button named `Download`, no `Toggle Interactivity` button, no background and 3 edges.
- **Proof.** Screenshots `01.png` onward, plus `result.json`, in the run's `canvas/` folder.

## Gotchas

- The background and controls in the other stories come from the story wrapper, not from `<FreeFlow>`.
