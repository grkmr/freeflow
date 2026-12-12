# FreeFlow

React Flow graphs that lay themselves out. FreeFlow positions your nodes and routes your edges with [ELK](https://eclipse.dev/elk/), and draws the edges with labels, markers and click handlers.

## Install

```bash
pnpm add @grkmr/freeflow react react-dom
```

Import the styles once, e.g. next to where you use FreeFlow. They include React Flow's styles:

```ts
import "@grkmr/freeflow/style.css";
```

The JavaScript itself imports no CSS, so it also works where packages aren't bundled, like Next.js server rendering, without `transpilePackages`.

## Usage

```tsx
import {
	type CircleNode,
	type EdgeType,
	FreeFlow,
	MarkerType,
	type RectangleNode,
} from "@grkmr/freeflow";
import "@grkmr/freeflow/style.css";
import type { NodeProps } from "@xyflow/react";

type BoxNode = RectangleNode<{ label: string }, "box">;
type DotNode = CircleNode<{ label: string }, "dot">;

const Box = ({ data }: NodeProps<BoxNode>) => (
	<div className="box">{data.label}</div>
);

const Dot = ({ data }: NodeProps<DotNode>) => (
	<div className="dot">{data.label}</div>
);

const nodeTypes = { box: Box, dot: Dot };

const nodes: (BoxNode | DotNode)[] = [
	{
		id: "a",
		type: "dot",
		position: { x: 0, y: 0 },
		data: { label: "start", shape: "circle" },
	},
	{
		id: "b",
		type: "box",
		position: { x: 0, y: 0 },
		data: { label: "parse", shape: "rectangle" },
	},
];

const edges: EdgeType[] = [
	{
		id: "a-b",
		source: "a",
		target: "b",
		label: "raw",
		markerEnd: { type: MarkerType.ArrowClosed },
	},
];

export const App = () => (
	<div style={{ height: "100vh" }}>
		<FreeFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} />
	</div>
);
```

Positions are set by the layout, so `{ x: 0, y: 0 }` is fine. Define `nodeTypes` and `layoutOptions` outside your component, and keep `edges` stable (e.g. with `useMemo`): a new object on every render starts a new layout. Changing `nodes` or `edges` lays the graph out again, so you can add, remove or change them without remounting.

## Nodes

Every node extends `RectangleNode` or `CircleNode` and says its shape in `data.shape` (`"rectangle"` or `"circle"`). Edges into circle nodes end on the circle instead of the bounding box.

Your node components don't need a `Handle`. React Flow draws no edges for a node without handles, so FreeFlow sets a target and a source handle in each node's `handles` field. It renders no handle elements.

## Edges

| Field                      | Description                                                                                                           |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `id`, `source`, `target`   | Like React Flow. Ids must be unique.                                                                                  |
| `label`                    | Label in the middle of the edge.                                                                                      |
| `startLabel`, `endLabel`   | Labels at the source and target end.                                                                                  |
| `style`                    | SVG styles, e.g. `{ strokeWidth: 3 }` or `{ strokeDasharray: "6 4" }`.                                                |
| `animated`                 | Moving dashes.                                                                                                        |
| `markerStart`, `markerEnd` | `{ type: MarkerType.Arrow }`, `{ type: MarkerType.ArrowClosed }` or one of `EDGE_MARKERS.circle`, `.diamond`, `.bar`. |
| `onClick`                  | `(edge, event) => void`. Makes the line, its labels and an icon clickable.                                            |
| `clickIcon`                | Icon of clickable edges. An info icon by default, `null` hides it.                                                    |

Self-loops (`source === target`) are supported, also several on one node.

### Marker colors

`EDGE_MARKERS` and custom markers use the default edge stroke color. To give one a color of its own, pass it as an object with `type` and `color`:

```tsx
const edge = {
	id: "a-b",
	source: "a",
	target: "b",
	style: { stroke: "#e11d48" },
	markerEnd: { type: EDGE_MARKERS.diamond, color: "#e11d48" },
};
```

FreeFlow defines one marker per marker and color pair, so edges with the same pair share it. For React Flow's `MarkerType.Arrow` and `MarkerType.ArrowClosed`, use React Flow's own `color` field.

### Custom markers

Define your own markers with `defineMarkers`, pass them to `FreeFlow` as `markers`, and use their ids as `markerStart` or `markerEnd`. Draw each marker in a 10×10 box pointing right, with its tip at `x = 10`. `currentColor` is the marker color, and `size` is the rendered size in pixels. A marker flips automatically when used as `markerStart`.

```tsx
import { defineMarkers, FreeFlow } from "@grkmr/freeflow";

const MARKERS = defineMarkers({
	openArrow: {
		size: 12,
		children: (
			<path
				d="M 1 1 L 10 5 L 1 9"
				fill="none"
				stroke="currentColor"
				strokeWidth={1.5}
			/>
		),
	},
});

const edges = [
	{ id: "a-b", source: "a", target: "b", markerEnd: MARKERS.ids.openArrow },
];

<FreeFlow nodes={nodes} edges={edges} markers={MARKERS} />;
```

`MARKERS.ids` is typed, so a misspelled marker name is a type error. Define the markers outside your component.

## Layout

Pass [ELK layout options](https://eclipse.dev/elk/reference/options.html) as `layoutOptions`. The default is a top-down layered layout with curved edges:

```tsx
const layoutOptions = {
	"elk.algorithm": "layered",
	"elk.direction": "RIGHT",
	"elk.edgeRouting": "ORTHOGONAL",
};

<FreeFlow layoutOptions={layoutOptions} nodes={nodes} edges={edges} />;
```

`elk.edgeRouting` can be `SPLINES`, `ORTHOGONAL` or `POLYLINE`. The `layered` algorithm also places the labels and makes room for them.

All other React Flow props, like `onMoveStart` or `minZoom`, are passed through.

## Development

```bash
pnpm install
pnpm storybook   # stories on http://localhost:6006
pnpm lint        # oxlint, no comments in code or CSS, oxfmt --check (pnpm lint:fix to fix)
pnpm typecheck
pnpm build
```

## Release

```bash
pnpm release
```

Bumps the version, tags and pushes. The `Release` workflow then checks, builds and publishes to npm.
