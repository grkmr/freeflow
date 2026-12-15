import {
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
import { useLayout } from "./hooks/useLayout";
import type {
	EdgeType,
	FreeFlowNode,
	LayoutSettings,
	NodeInput,
} from "./types/FreeFlow";

type FreeFlowProps = {
	edges: EdgeType[];
	onLayoutError?: ((error: Error) => void) | undefined;
	onLayoutLoading?: ((loading: boolean) => void) | undefined;
	nodes: NodeInput[];
} & LayoutSettings &
	Omit<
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

const ORIGIN = { x: 0, y: 0 };

const HANDLES: NodeHandle[] = [
	{ type: "target", position: Position.Top, x: 0, y: 0 },
	{ type: "source", position: Position.Bottom, x: 0, y: 0 },
];

const InnerFlow = ({
	edges,
	layoutEngine,
	layoutOptions,
	nodes,
	fitView,
	fitViewOptions,
	onLayoutError,
	onLayoutLoading,
	children,
	...props
}: FreeFlowProps) => {
	const layout = useMemo(
		() => ({ layoutEngine, layoutOptions }) as LayoutSettings,
		[layoutEngine, layoutOptions],
	);

	const nodesWithHandles = useMemo(
		() =>
			nodes.map((node): FreeFlowNode => ({
				...node,
				position: node.position ?? ORIGIN,
				handles: HANDLES,
			})),
		[nodes],
	);

	const layoutEdges: LayoutEdgeType[] = useMemo(() => {
		const loopCounts = new Map<string, number>();
		return edges.map((original) => {
			const {
				startLabel,
				endLabel,
				onClick,
				clickIcon,
				markerStart,
				markerEnd,
				layoutOptions,
				...edge
			} = original;
			const loopIndex =
				edge.source === edge.target ? (loopCounts.get(edge.source) ?? 0) : 0;
			if (edge.source === edge.target)
				loopCounts.set(edge.source, loopIndex + 1);
			return {
				...edge,
				type: "layout",
				data: {
					startLabel,
					endLabel,
					markerStart,
					markerEnd,
					onClick: onClick && ((event) => onClick(original, event)),
					clickIcon,
					layoutOptions,
					loopIndex,
				},
			} satisfies LayoutEdgeType;
		});
	}, [edges]);

	useLayout({
		layout,
		nodes: nodesWithHandles,
		edges: layoutEdges,
		fitViewAfterLayout: fitView,
		fitViewOptions,
		onLayoutError,
		onLayoutLoading,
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
			{children}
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
