import {
	Background,
	Controls,
	type EdgeTypes,
	Handle,
	type NodeProps,
	type NodeTypes,
	Position,
	ReactFlow,
	ReactFlowProvider,
} from "@xyflow/react";
import styles from "./FreeFlow.module.css";
import "@xyflow/react/dist/style.css";
import { type ComponentProps, type ComponentType, useMemo } from "react";
import { LayoutEdge, type LayoutEdgeType } from "./edges/edge";
import { EdgeMarkerDefinitions, type Markers } from "./edges/markers";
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

const withHandles = (NodeComponent: ComponentType<NodeProps>) => {
	const NodeWithHandles = (props: NodeProps) => (
		<>
			<NodeComponent {...props} />
			<Handle type="target" position={Position.Top} isConnectable={false} />
			<Handle type="source" position={Position.Bottom} isConnectable={false} />
		</>
	);
	return NodeWithHandles;
};

const InnerFlow = ({
	edges,
	layoutOptions = DEFAULT_LAYOUT_OPTIONS,
	markers,
	nodes,
	nodeTypes,
	fitView,
	fitViewOptions,
	...props
}: FreeFlowProps) => {
	const nodeTypesWithHandles: NodeTypes | undefined = useMemo(
		() =>
			nodeTypes &&
			Object.fromEntries(
				Object.entries(nodeTypes).map(([type, component]) => [
					type,
					withHandles(component),
				]),
			),
		[nodeTypes],
	);

	const layoutEdges: LayoutEdgeType[] = useMemo(
		() =>
			edges.map((original) => {
				const { startLabel, endLabel, onClick, clickIcon, ...edge } = original;
				return {
					...edge,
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

	useLayout({
		engine: "elk",
		nodes,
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
			{...(nodeTypesWithHandles && { nodeTypes: nodeTypesWithHandles })}
			defaultNodes={nodes}
			defaultEdges={layoutEdges}
			{...props}
		>
			<EdgeMarkerDefinitions markers={markers} />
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
