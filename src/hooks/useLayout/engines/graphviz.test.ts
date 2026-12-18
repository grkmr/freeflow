import { expect, test } from "vitest";
import type { LayoutEdgeType } from "../../../edges/edge";
import type { FreeFlowNode, Position } from "../../../types/FreeFlow";
import { graphvizLayout } from "./graphviz";

const SIZE = 40;

const node = (id: string): FreeFlowNode => ({
	id,
	position: { x: 0, y: 0 },
	data: {},
	measured: { width: SIZE, height: SIZE },
});

const edge = (source: string, target: string): LayoutEdgeType => ({
	id: `${source}-${target}`,
	source,
	target,
	type: "layout",
	data: {},
});

const closestNode = (
	nodes: { id: string; position: Position }[],
	point: Position | undefined,
) => {
	const distance = ({ position }: { position: Position }) =>
		Math.hypot(
			position.x + SIZE / 2 - (point?.x ?? 0),
			position.y + SIZE / 2 - (point?.y ?? 0),
		);
	return [...nodes].sort((a, b) => distance(a) - distance(b))[0]?.id;
};

test("routes each edge from its source when edges are not grouped by source", async () => {
	const { nodes, edges } = await graphvizLayout(
		["a", "b", "c", "d", "e"].map(node),
		[edge("a", "b"), edge("a", "c"), edge("c", "d"), edge("b", "e")],
	);

	for (const { source, data } of edges) {
		expect(closestNode(nodes, data?.route?.start)).toBe(source);
	}
});

test("routes each edge from its source when an edge sets its own Graphviz id", async () => {
	const { nodes, edges } = await graphvizLayout(
		["a", "b", "c"].map(node),
		[edge("b", "c"), edge("a", "b")].map((edge) => ({
			...edge,
			data: { layoutOptions: { id: "own" } },
		})),
	);

	for (const { source, data } of edges) {
		expect(closestNode(nodes, data?.route?.start)).toBe(source);
	}
});
