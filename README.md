# FreeFlow

React Flow graphs that lay themselves out. FreeFlow positions your nodes and routes your edges with [ELK](https://eclipse.dev/elk/), [Graphviz](https://graphviz.org) or [graphlay](https://aarkue.github.io/graphlay/), and draws the edges with labels, markers and click handlers.

## Install

```bash
pnpm add @grkmr/freeflow @xyflow/react react react-dom
```

FreeFlow runs on React Flow 12 and 13, and uses the copy your app installs. Import React Flow's styles and FreeFlow's once, e.g. next to where you use FreeFlow:

```ts
import "@xyflow/react/dist/style.css";
import "@grkmr/freeflow/style.css";
```

The JavaScript itself imports no CSS, so it also works where packages aren't bundled, like Next.js server rendering, without `transpilePackages`.

## Usage

```tsx
import {
	type CircleNode,
	EDGE_MARKERS,
	type EdgeType,
	FreeFlow,
	type NodeInput,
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

const nodes: NodeInput<BoxNode | DotNode>[] = [
	{
		id: "a",
		type: "dot",
		data: { label: "start", shape: "circle" },
	},
	{
		id: "b",
		type: "box",
		data: { label: "parse" },
	},
];

const edges: EdgeType[] = [
	{
		id: "a-b",
		source: "a",
		target: "b",
		label: "raw",
		markerEnd: EDGE_MARKERS.arrowClosed,
	},
];

export const App = () => (
	<div style={{ height: "100vh" }}>
		<FreeFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} />
	</div>
);
```

Positions are set by the layout, so nodes need none. `NodeInput<N>` is your node type `N` with `position` optional. Use `N` itself for `NodeProps`. Define `nodeTypes` outside your component, and keep `nodes` and `edges` stable (e.g. with `useMemo`): a new array on every render starts a new layout. `layoutOptions` are compared by value, so writing them inline is fine. Changing `nodes` or `edges` lays the graph out again, so you can add, remove or change them without remounting.

## Nodes

Every node is a `ShapeNode` and says its shape in `data.shape`. A node without one is a rectangle. `RectangleNode` and `CircleNode` are shorthands for the first two. Edges end on the shape's outline instead of the bounding box:

| `shape`     | Outline, as a CSS `clip-path` on the node's box              |
| ----------- | ------------------------------------------------------------ |
| `rectangle` | The bounding box.                                            |
| `circle`    | The ellipse inside the box, `border-radius: 50%`.            |
| `diamond`   | `polygon(50% 0, 100% 50%, 50% 100%, 0 50%)`                  |
| `triangle`  | `polygon(50% 0, 100% 100%, 0 100%)`                          |
| `hexagon`   | `polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)` |

Draw your node in that outline, for example with the `clip-path` above.

Your node components don't need a `Handle`. React Flow draws no edges for a node without handles, so FreeFlow wraps each component in `nodeTypes` and adds a hidden target and source handle. Nodes without a type use React Flow's default node, which has its own handles.

## Edges

| Field                      | Description                                                                                                                                                                                           |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `source`, `target`   | Like React Flow. Ids must be unique.                                                                                                                                                                  |
| `label`                    | Label in the middle of the edge. A string or number label on an edge with `style.stroke` is filled with that color.                                                                                   |
| `startLabel`, `endLabel`   | Labels at the source and target end.                                                                                                                                                                  |
| `style`                    | SVG styles, e.g. `{ strokeWidth: 3 }` or `{ strokeDasharray: "6 4" }`.                                                                                                                                |
| `animated`                 | Moving dashes.                                                                                                                                                                                        |
| `markerStart`, `markerEnd` | A marker shape: one of `EDGE_MARKERS.arrow`, `.arrowClosed`, `.circle`, `.diamond`, `.bar`, or your own. Drawn in the edge's `style.stroke`.                                                          |
| `onClick`                  | `(edge, event) => void`. Makes the line, its labels and an icon clickable.                                                                                                                            |
| `clickIcon`                | Icon of clickable edges. An info icon by default, `null` hides it.                                                                                                                                    |
| `layoutOptions`            | Options for the layout engine on this edge, as strings, like a node's `layoutOptions`: ELK edge options, Graphviz edge attributes, or graphlay edge fields such as `weight` or `reverse_for_ranking`. |

Self-loops (`source === target`) are supported, also several on one node.

### Custom markers

A marker is a shape: a `size` in pixels and SVG `children` drawn in a 10×10 box pointing right, with the tip at `x = 10`. Use `currentColor` for the parts that take the edge's color. Each edge draws its own markers in its `style.stroke`, or React Flow's default edge color without one. A shape's optional `color` overrides that, for example `{ ...EDGE_MARKERS.diamond, color: "#2563eb" }`. A marker flips automatically when used as `markerStart`.

```tsx
import type { MarkerShape } from "@grkmr/freeflow";

const HOLLOW_DIAMOND: MarkerShape = {
	size: 14,
	children: (
		<path
			d="M 0.5 5 L 5 1.5 L 9.5 5 L 5 8.5 Z"
			fill="#ffffff"
			stroke="currentColor"
		/>
	),
};

const edges = [
	{
		id: "a-b",
		source: "a",
		target: "b",
		style: { stroke: "#e11d48" },
		markerEnd: HOLLOW_DIAMOND,
	},
];
```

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

`elk.edgeRouting` can be `SPLINES`, `ORTHOGONAL` or `POLYLINE`. Nodes and edges take their own ELK options in `layoutOptions`, such as `elk.layered.priority.direction` on an edge. The `layered` algorithm also places the labels and makes room for them.

### Graphviz

Set `layoutEngine="graphviz"` to lay the graph out with [Graphviz](https://graphviz.org) instead. It runs as WebAssembly and is only loaded when you use it. Its `layoutOptions` are [Graphviz graph attributes](https://graphviz.org/docs/graph/), plus `layout` to pick the [layout engine](https://graphviz.org/docs/layouts/) (`dot` by default):

```tsx
const layoutOptions = {
	layout: "dot",
	rankdir: "LR",
	splines: "ortho",
};

<FreeFlow
	layoutEngine="graphviz"
	layoutOptions={layoutOptions}
	nodes={nodes}
	edges={edges}
/>;
```

A node's `layoutOptions` are Graphviz node attributes, and an edge's are Graphviz edge attributes, such as `constraint: "false"`. `dot` makes room for the labels. The other layouts lengthen edges that carry labels, but they don't check labels against each other, so labels can still overlap.

### graphlay

Set `layoutEngine="graphlay"` to lay the graph out with [graphlay](https://aarkue.github.io/graphlay/), a deterministic layered engine. It runs as WebAssembly and is only loaded when you use it. Its `layoutOptions` are typed [graphlay options](https://aarkue.github.io/graphlay/docs/guide), plus `preset` to pick the preset (`layered` by default):

```tsx
const layoutOptions = {
	preset: "process_map",
	direction: "leftright",
	routing: { style: "diagonal" },
	spacing: { node_gap: 40 },
} satisfies GraphlayLayoutOptions;

<FreeFlow
	layoutEngine="graphlay"
	layoutOptions={layoutOptions}
	nodes={nodes}
	edges={edges}
/>;
```

The default is `{ preset: "layered", direction: "topbottom" }`, because graphlay itself lays out left to right. A node's or edge's `layoutOptions` are graphlay node or edge fields as strings, with nested fields joined by dots, such as `rank: "last"` or `"margin.top": "8"`. graphlay makes room for center labels. Start and end labels are placed along the edge.

### Switching engines

Each engine takes its own `layoutOptions`, so keep an engine and its options together as `LayoutSettings` and spread them:

```tsx
const SETTINGS = {
	elk: { layoutEngine: "elk", layoutOptions: { "elk.direction": "RIGHT" } },
	graphviz: { layoutEngine: "graphviz", layoutOptions: { rankdir: "LR" } },
	graphlay: {
		layoutEngine: "graphlay",
		layoutOptions: { direction: "leftright" },
	},
} satisfies Record<LayoutEngine, LayoutSettings>;

<FreeFlow {...SETTINGS[engine]} nodes={nodes} edges={edges} />;
```

### Layout loading

Before the first layout lands, the nodes sit piled at the origin. To cover them or show a loading state, pass `onLayoutLoading`. It gets `true` from mount and whenever a new layout starts, for example when `nodes` change, and `false` once that layout is done or has failed. A graph without nodes reports `false`:

```tsx
const [loading, setLoading] = useState(true);

<>
	{loading && <Spinner />}
	<FreeFlow onLayoutLoading={setLoading} nodes={nodes} edges={edges} />
</>;
```

### Ranks

To pin a node to the first or last layer, use the engine's own node option in `layoutOptions`:

|             | ELK                                               | Graphviz      | graphlay        |
| ----------- | ------------------------------------------------- | ------------- | --------------- |
| first layer | `"elk.layered.layering.layerConstraint": "FIRST"` | `rank: "min"` | `rank: "first"` |
| last layer  | `"elk.layered.layering.layerConstraint": "LAST"`  | `rank: "max"` | `rank: "last"`  |

Graphviz has no rank attribute on nodes, only on subgraphs. So FreeFlow takes a node's `rank` option out of its attributes and puts all nodes with the same `rank` value in one subgraph `{ rank=…; … }`. The value is a Graphviz rank (`same`, `min`, `max`, `source` or `sink`), optionally followed by `:` and a group name. Nodes with `rank: "same:1"` share one rank, and nodes with `rank: "same:2"` share another.

### Layout errors

A layout fails when an engine rejects its options, such as an unknown ELK algorithm or a graphlay `limits.max_nodes` below the node count. The nodes then keep their last positions. FreeFlow logs the error with `console.error`, or passes it to `onLayoutError` when you set one:

```tsx
const [error, setError] = useState<Error>();

<FreeFlow
	layoutEngine="graphlay"
	layoutOptions={layoutOptions}
	onLayoutError={setError}
	nodes={nodes}
	edges={edges}
/>;
```

All other React Flow props, like `onMoveStart` or `minZoom`, are passed through.

## Canvas

FreeFlow renders no background and no controls. Add React Flow's components as children, with your own buttons if you like:

```tsx
import { Background, ControlButton, Controls } from "@xyflow/react";

<FreeFlow nodes={nodes} edges={edges}>
	<Background />
	<Controls showInteractive={false}>
		<ControlButton onClick={download} title="Download">
			<DownloadIcon />
		</ControlButton>
	</Controls>
</FreeFlow>;
```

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
