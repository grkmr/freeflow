import "@xyflow/react/dist/style.css";
import type { NodeProps } from "@xyflow/react";
import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { FreeFlow } from "./FreeFlow";
import type { EdgeType, NodeInput, RectangleNode } from "./types/FreeFlow";

type BoxNode = RectangleNode<{ label: string }, "box">;

const Box = ({ data }: NodeProps<BoxNode>) => (
	<div style={{ width: 80, height: 40 }}>{data.label}</div>
);

const nodeTypes = { box: Box };

const nodes: NodeInput<BoxNode>[] = ["a", "b", "c"].map((id) => ({
	id,
	type: "box",
	data: { label: id },
}));

const edges: EdgeType[] = [
	{ id: "a-b", source: "a", target: "b" },
	{ id: "b-c", source: "b", target: "c" },
];

test("draws edges between custom nodes that render no handles", async () => {
	const onError = vi.fn();
	const screen = await render(
		<div style={{ width: 600, height: 400 }}>
			<FreeFlow
				nodes={nodes}
				edges={edges}
				nodeTypes={nodeTypes}
				onError={onError}
			/>
		</div>,
	);

	await expect
		.poll(() => screen.container.querySelectorAll(".react-flow__edge-path"))
		.toHaveLength(edges.length);
	expect(onError).not.toHaveBeenCalled();
});
