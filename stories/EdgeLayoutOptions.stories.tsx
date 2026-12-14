import { useMemo } from "react";
import preview from "../.storybook/preview";
import type { LayoutEngine } from "../src";
import { Flow, graph } from "./flow";

const EDGE_OPTIONS: Record<
	LayoutEngine,
	{ edge: "x-y" | "y-x"; options: Record<string, string> }
> = {
	elk: { edge: "x-y", options: { "elk.layered.priority.direction": "10" } },
	graphviz: { edge: "x-y", options: { constraint: "false" } },
	graphlay: { edge: "x-y", options: { reverse_for_ranking: "true" } },
};

const EdgeOptionsFlow = ({
	engine,
	options,
}: {
	engine: LayoutEngine;
	options: boolean;
}) => {
	const { nodes, edges } = useMemo(() => {
		const { edge, options: layoutOptions } = EDGE_OPTIONS[engine];
		const withOptions = (id: "x-y" | "y-x") =>
			options && edge === id ? { layoutOptions } : {};
		return graph([
			["x", "y", withOptions("x-y")],
			["y", "x", withOptions("y-x")],
		]);
	}, [engine, options]);
	return (
		<Flow key={engine} nodes={nodes} edges={edges} layoutEngine={engine} />
	);
};

const meta = preview.meta({
	title: "Layout/Edge Options",
	component: EdgeOptionsFlow,
	argTypes: {
		engine: { control: "select", options: ["elk", "graphviz", "graphlay"] },
	},
	args: { engine: "elk", options: true },
});

export const Elk = meta.story({});
export const ElkWithout = meta.story({ args: { options: false } });
export const Graphviz = meta.story({ args: { engine: "graphviz" } });
export const GraphvizWithout = meta.story({
	args: { engine: "graphviz", options: false },
});
export const Graphlay = meta.story({ args: { engine: "graphlay" } });
export const GraphlayWithout = meta.story({
	args: { engine: "graphlay", options: false },
});
