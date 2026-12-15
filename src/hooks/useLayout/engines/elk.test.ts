import { expect, test } from "vitest";
import type { LayoutEdgeType } from "../../../edges/edge";
import type { FreeFlowNode } from "../../../types/FreeFlow";
import { elkLayout } from "./elk";

const node = (id: string): FreeFlowNode => ({
	id,
	position: { x: 0, y: 0 },
	data: {},
	measured: { width: 40, height: 40 },
});

test("places a center label with empty text between its nodes", async () => {
	const edge: LayoutEdgeType = {
		id: "a-b",
		source: "a",
		target: "b",
		type: "layout",
		label: "",
		data: { onClick: () => {} },
	};

	const { nodes, edges } = await elkLayout([node("a"), node("b")], [edge], {
		"elk.direction": "RIGHT",
	});

	const [source, target] = nodes;
	const center = edges[0]?.data?.route?.labels?.center;
	expect(center?.x).toBeGreaterThan((source?.position.x ?? 0) + 40);
	expect(center?.x).toBeLessThan(target?.position.x ?? 0);
});
