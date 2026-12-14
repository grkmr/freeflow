import { Background, Controls } from "@xyflow/react";
import type { ComponentProps } from "react";
import { EDGE_MARKERS, type EdgeType, FreeFlow, type NodeInput } from "../src";
import {
	NODE_TYPES,
	type PolygonNode,
	type PolygonShape,
	type RectangleNode,
	type RoundNode,
} from "./nodes";

export type StoryEdge = EdgeType & { description?: string };

type Connection = [source: string, target: string, edge?: Partial<StoryEdge>];

type GraphOptions = {
	round?: string[];
	polygons?: Record<string, PolygonShape>;
	nodeLayoutOptions?: Record<string, Record<string, string>>;
};

export const graph = (
	connections: Connection[],
	{ round = [], polygons = {}, nodeLayoutOptions = {} }: GraphOptions = {},
) => {
	const ids = [...new Set(connections.flatMap(([s, t]) => [s, t]))];
	const nodes = ids.map(
		(id): NodeInput<RoundNode | RectangleNode | PolygonNode> => {
			const base = {
				id,
				...(nodeLayoutOptions[id] && { layoutOptions: nodeLayoutOptions[id] }),
			};
			const polygon = polygons[id];
			if (polygon) {
				return {
					...base,
					type: "polygon",
					data: { label: id, shape: polygon },
				};
			}
			return round.includes(id)
				? { ...base, type: "round", data: { label: id, shape: "circle" } }
				: {
						...base,
						type: "rectangle",
						data: { label: id },
					};
		},
	);
	const edges = connections.map(([source, target, edge], index): StoryEdge => ({
		id: `${source}-${target}-${index}`,
		source,
		target,
		markerEnd: EDGE_MARKERS.arrowClosed,
		...edge,
	}));
	return { nodes, edges };
};

type FlowProps = ComponentProps<typeof FreeFlow>;

export const BareFlow = (props: FlowProps) => (
	<div style={{ height: "100vh" }}>
		<FreeFlow nodeTypes={NODE_TYPES} fitView {...props} />
	</div>
);

export const Flow = (props: FlowProps) => (
	<BareFlow {...props}>
		<Background />
		<Controls />
	</BareFlow>
);
