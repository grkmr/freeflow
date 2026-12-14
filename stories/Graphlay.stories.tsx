import { useMemo } from "react";
import preview from "../.storybook/preview";
import type { GraphlayLayoutOptions } from "../src";
import { Flow, graph } from "./flow";

const { nodes, edges } = graph(
	[
		["fetch", "parse", { label: "raw" }],
		["fetch", "cache"],
		["parse", "validate"],
		["parse", "enrich", { label: "records", startLabel: "1", endLabel: "*" }],
		["cache", "enrich"],
		["validate", "transform"],
		["enrich", "transform"],
		["transform", "store"],
		["store", "notify"],
		["store", "fetch", { label: "retry" }],
	],
	{ round: ["fetch", "notify"], polygons: { validate: "diamond" } },
);

type GraphlayArgs = {
	preset: "layered" | "process_map" | "hub_and_spoke" | "hub_and_spoke_flow";
	direction: "topbottom" | "leftright";
	routing: "orthogonal" | "diagonal";
};

const GraphlayFlow = ({ preset, direction, routing }: GraphlayArgs) => {
	const layoutOptions = useMemo(
		(): GraphlayLayoutOptions => ({
			preset,
			direction,
			routing: { style: routing },
		}),
		[preset, direction, routing],
	);
	return (
		<Flow
			nodes={nodes}
			edges={edges}
			layoutEngine="graphlay"
			layoutOptions={layoutOptions}
		/>
	);
};

const meta = preview.meta({
	title: "Layout/Graphlay",
	component: GraphlayFlow,
	argTypes: {
		preset: {
			control: "select",
			options: [
				"layered",
				"process_map",
				"hub_and_spoke",
				"hub_and_spoke_flow",
			],
		},
		direction: { control: "select", options: ["topbottom", "leftright"] },
		routing: { control: "select", options: ["orthogonal", "diagonal"] },
	},
	args: { preset: "layered", direction: "topbottom", routing: "orthogonal" },
});

export const Down = meta.story({});
export const Right = meta.story({ args: { direction: "leftright" } });
export const Diagonal = meta.story({ args: { routing: "diagonal" } });
export const ProcessMap = meta.story({ args: { preset: "process_map" } });

const pinned = graph(
	[
		["request", "auth"],
		["auth", "handler"],
		["auth", "audit"],
		["handler", "response"],
	],
	{ nodeLayoutOptions: { audit: { rank: "last" } } },
);

export const PerNodeOptions = meta.story({
	render: () => (
		<Flow
			nodes={pinned.nodes}
			edges={pinned.edges}
			layoutEngine="graphlay"
			layoutOptions={{ preset: "layered", direction: "topbottom" }}
		/>
	),
});
