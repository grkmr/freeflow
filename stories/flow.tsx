import type { ComponentProps } from "react";
import { type EdgeType, FreeFlow, MarkerType } from "../src";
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
	const nodes = ids.map((id): RoundNode | RectangleNode | PolygonNode => {
		const base = {
			id,
			position: { x: 0, y: 0 },
			...(nodeLayoutOptions[id] && { layoutOptions: nodeLayoutOptions[id] }),
		};
		const polygon = polygons[id];
		if (polygon) {
			return { ...base, type: "polygon", data: { label: id, shape: polygon } };
		}
		return round.includes(id)
			? { ...base, type: "round", data: { label: id, shape: "circle" } }
			: { ...base, type: "rectangle", data: { label: id, shape: "rectangle" } };
	});
	const edges = connections.map(([source, target, edge], index): StoryEdge => ({
		id: `${source}-${target}-${index}`,
		source,
		target,
		markerEnd: { type: MarkerType.ArrowClosed },
		...edge,
	}));
	return { nodes, edges };
};

export const Flow = (props: ComponentProps<typeof FreeFlow>) => (
	<div style={{ height: "100vh" }}>
		<FreeFlow nodeTypes={NODE_TYPES} fitView {...props} />
	</div>
);
