import { useCallback, useMemo, useState } from "react";
import preview from "../.storybook/preview";
import {
	defineMarkers,
	EDGE_MARKERS,
	type EdgeType,
	type FreeFlowNode,
	MarkerType,
} from "../src";
import { EdgePopover, getAnchor, type OpenEdge } from "./EdgePopover";
import { Flow, graph, type StoryEdge } from "./flow";

const meta = preview.meta({
	title: "Edges",
	component: Flow,
	argTypes: {
		nodes: { table: { disable: true } },
		edges: { table: { disable: true } },
	},
});

export const Labels = meta.story({
	args: graph([
		["customer", "order", { label: "places", startLabel: "1", endLabel: "*" }],
		["order", "item", { label: "contains" }],
		["order", "invoice", { startLabel: "1", endLabel: "0..1" }],
	]),
});

const STORY_MARKERS = defineMarkers({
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

export const Markers = meta.story({
	args: {
		...graph([
			[
				"source",
				"arrow",
				{ label: "Arrow", markerEnd: { type: MarkerType.Arrow } },
			],
			["source", "arrowClosed", { label: "ArrowClosed" }],
			["source", "circle", { label: "circle", markerEnd: EDGE_MARKERS.circle }],
			[
				"source",
				"diamond",
				{ label: "diamond", markerEnd: EDGE_MARKERS.diamond },
			],
			[
				"source",
				"bar",
				{ label: "bar (start)", markerStart: EDGE_MARKERS.bar },
			],
			[
				"source",
				"custom",
				{ label: "custom", markerEnd: STORY_MARKERS.ids.openArrow },
			],
		]),
		markers: STORY_MARKERS,
	},
});

const red = { stroke: "#e11d48" };
const blue = { stroke: "#2563eb" };

export const ColoredMarkers = meta.story({
	args: {
		...graph([
			[
				"source",
				"diamond",
				{
					label: "red diamond",
					style: red,
					markerEnd: { type: EDGE_MARKERS.diamond, color: red.stroke },
				},
			],
			[
				"source",
				"again",
				{
					label: "red diamond again",
					style: red,
					markerEnd: { type: EDGE_MARKERS.diamond, color: red.stroke },
				},
			],
			[
				"source",
				"custom",
				{
					label: "blue custom",
					style: blue,
					markerEnd: { type: STORY_MARKERS.ids.openArrow, color: blue.stroke },
				},
			],
			[
				"source",
				"plain",
				{ label: "uncolored", markerEnd: EDGE_MARKERS.diamond },
			],
		]),
		markers: STORY_MARKERS,
	},
});

export const Styles = meta.story({
	args: graph([
		[
			"source",
			"dashed",
			{ label: "dashed", style: { strokeDasharray: "6 4" } },
		],
		["source", "thick", { label: "thick", style: { strokeWidth: 3 } }],
		[
			"source",
			"colored",
			{
				label: "colored",
				style: { stroke: "#e11d48" },
				markerEnd: { type: MarkerType.ArrowClosed, color: "#e11d48" },
			},
		],
		["source", "animated", { label: "animated", animated: true }],
	]),
});

export const SelfLoops = meta.story({
	args: graph(
		[
			["retry", "retry"],
			["queue", "queue"],
			["queue", "queue", { style: { strokeDasharray: "6 4" } }],
			["queue", "queue", { label: "requeue" }],
			["retry", "queue"],
		],
		{ round: ["queue"] },
	),
});

const WarningIcon = () => (
	<svg viewBox="0 0 12 12" aria-hidden="true">
		<path d="M6 0.8 L11.5 10.8 H0.5 Z" fill="#f59e0b" />
		<rect x="5.3" y="4" width="1.4" height="3.8" rx="0.5" fill="#ffffff" />
		<circle cx="6" cy="9.1" r="0.8" fill="#ffffff" />
	</svg>
);

const clickable = graph([
	[
		"checkout",
		"payment",
		{ label: "pay", description: "Charges the card via the payment service." },
	],
	[
		"checkout",
		"receipt",
		{ description: "A receipt is emailed to the customer." },
	],
	[
		"payment",
		"fraud",
		{
			startLabel: "on risk",
			description: "Risky payments are held for review.",
			clickIcon: <WarningIcon />,
		},
	],
	[
		"payment",
		"ledger",
		{
			label: "book",
			description: "The payment is booked without an icon.",
			clickIcon: null,
		},
	],
	["checkout", "orders", { label: "submit" }],
]);

const ClickableFlow = ({
	nodes,
	edges: base,
}: {
	nodes: FreeFlowNode[];
	edges: StoryEdge[];
}) => {
	const [openEdge, setOpenEdge] = useState<OpenEdge>();
	const close = useCallback(() => setOpenEdge(undefined), []);
	const edges = useMemo(
		() =>
			base.map((edge): EdgeType =>
				edge.description
					? {
							...edge,
							onClick: (_, event) => setOpenEdge({ edge, ...getAnchor(event) }),
						}
					: edge,
			),
		[base],
	);
	return (
		<>
			<Flow nodes={nodes} edges={edges} onMoveStart={close} />
			{openEdge && <EdgePopover open={openEdge} onClose={close} />}
		</>
	);
};

export const Clickable = meta.story({
	args: clickable,
	render: (args) => <ClickableFlow nodes={args.nodes} edges={args.edges} />,
});
