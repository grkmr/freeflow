import {
	Background,
	Controls,
	type EdgeMarkerType,
	type EdgeTypes,
	type NodeHandle,
	Position,
	ReactFlow,
	ReactFlowProvider,
} from "@xyflow/react";
import styles from "./FreeFlow.module.css";
import "@xyflow/react/dist/style.css";
import { type ComponentProps, useMemo } from "react";
import { LayoutEdge, type LayoutEdgeType } from "./edges/edge";
import {
	type ColoredMarker,
	coloredMarkerId,
	EdgeMarkerDefinitions,
	isColoredMarker,
	type Markers,
} from "./edges/markers";
import { useLayout } from "./hooks/useLayout";
import { DEFAULT_LAYOUT_OPTIONS } from "./hooks/useLayout/config";
import type { EdgeType, FreeFlowNode } from "./types/FreeFlow";

type FreeFlowProps = {
	edges: EdgeType[];
	layoutOptions?: Record<string, string> | undefined;
	markers?: Markers | undefined;
	nodes: FreeFlowNode[];
} & Omit<
	ComponentProps<typeof ReactFlow>,
	| "edges"
	| "defaultEdges"
	| "nodes"
	| "defaultNodes"
	| "nodesDraggable"
	| "edgeTypes"
>;

const EDGE_TYPES = {
	layout: LayoutEdge,
} as const satisfies EdgeTypes;

const HANDLES: NodeHandle[] = [
	{ type: "target", position: Position.Top, x: 0, y: 0 },
	{ type: "source", position: Position.Bottom, x: 0, y: 0 },
];

const toMarker = (marker: EdgeMarkerType | ColoredMarker) =>
	isColoredMarker(marker) ? coloredMarkerId(marker) : marker;

const InnerFlow = ({
	edges,
	layoutOptions = DEFAULT_LAYOUT_OPTIONS,
	markers,
	nodes,
	fitView,
	fitViewOptions,
	...props
}: FreeFlowProps) => {
	const nodesWithHandles = useMemo(
		() => nodes.map((node) => ({ ...node, handles: HANDLES })),
		[nodes],
	);

	const layoutEdges: LayoutEdgeType[] = useMemo(
		() =>
			edges.map((original) => {
				const {
					startLabel,
					endLabel,
					onClick,
					clickIcon,
					markerStart,
					markerEnd,
					...edge
				} = original;
				return {
					...edge,
					...(markerStart && { markerStart: toMarker(markerStart) }),
					...(markerEnd && { markerEnd: toMarker(markerEnd) }),
					type: "layout",
					data: {
						startLabel,
						endLabel,
						onClick: onClick && ((event) => onClick(original, event)),
						clickIcon,
					},
				} satisfies LayoutEdgeType;
			}),
		[edges],
	);

	const coloredMarkers = useMemo(
		() => [
			...new Map(
				edges
					.flatMap(({ markerStart, markerEnd }) => [markerStart, markerEnd])
					.filter(isColoredMarker)
					.map((marker) => [coloredMarkerId(marker), marker]),
			).values(),
		],
		[edges],
	);

	useLayout({
		engine: "elk",
		nodes: nodesWithHandles,
		edges: layoutEdges,
		layoutOptions,
		fitViewAfterLayout: fitView,
		fitViewOptions,
	});

	return (
		<ReactFlow
			className={styles["freeFlow"]}
			nodesDraggable={false}
			edgeTypes={EDGE_TYPES}
			defaultNodes={nodesWithHandles}
			defaultEdges={layoutEdges}
			{...props}
		>
			<EdgeMarkerDefinitions
				markers={markers}
				coloredMarkers={coloredMarkers}
			/>
			<Background />
			<Controls />
		</ReactFlow>
	);
};

export const FreeFlow = (props: FreeFlowProps) => {
	return (
		<ReactFlowProvider>
			<InnerFlow {...props} />
		</ReactFlowProvider>
	);
};
