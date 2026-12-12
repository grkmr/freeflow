import { useMemo } from "react";
import preview from "../.storybook/preview";
import { Flow, graph } from "./flow";

const { nodes, edges } = graph(
	[
		["fetch", "parse", { label: "raw", startLabel: "1", endLabel: "*" }],
		["fetch", "cache"],
		["parse", "validate", { label: "tokens" }],
		["parse", "enrich"],
		["cache", "enrich", { endLabel: "0..1" }],
		["validate", "validate", { label: "retry" }],
		["validate", "transform"],
		["enrich", "transform", { label: "merged" }],
		["transform", "store"],
		["store", "notify", { startLabel: "1", endLabel: "n" }],
	],
	{ round: ["fetch", "notify"] },
);

type GraphvizArgs = {
	layout: "dot" | "neato" | "circo" | "twopi" | "fdp";
	rankdir: "TB" | "LR" | "BT" | "RL";
	splines: "true" | "ortho" | "polyline" | "line";
};

const GraphvizFlow = ({ layout, rankdir, splines }: GraphvizArgs) => {
	const layoutOptions = useMemo(
		() => ({ layout, rankdir, splines, overlap: "false" }),
		[layout, rankdir, splines],
	);
	return (
		<Flow
			nodes={nodes}
			edges={edges}
			layoutEngine="graphviz"
			layoutOptions={layoutOptions}
		/>
	);
};

const meta = preview.meta({
	title: "Layout/Graphviz",
	component: GraphvizFlow,
	argTypes: {
		layout: {
			control: "select",
			options: ["dot", "neato", "circo", "twopi", "fdp"],
		},
		rankdir: { control: "select", options: ["TB", "LR", "BT", "RL"] },
		splines: {
			control: "select",
			options: ["true", "ortho", "polyline", "line"],
		},
	},
	args: { layout: "dot", rankdir: "TB", splines: "true" },
});

export const Down = meta.story({});
export const Right = meta.story({ args: { rankdir: "LR" } });
export const Orthogonal = meta.story({ args: { splines: "ortho" } });
export const Polyline = meta.story({ args: { splines: "polyline" } });
export const Neato = meta.story({ args: { layout: "neato" } });
export const Circo = meta.story({ args: { layout: "circo" } });
