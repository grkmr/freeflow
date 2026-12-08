import preview from "../.storybook/preview";
import { Flow, graph } from "./flow";

const meta = preview.meta({
	title: "Nodes",
	component: Flow,
	argTypes: {
		nodes: { table: { disable: true } },
		edges: { table: { disable: true } },
	},
});

export const Shapes = meta.story({
	args: graph(
		[
			["client", "api"],
			["api", "cache"],
			["api", "db"],
			["cache", "db"],
		],
		{ round: ["client", "cache"] },
	),
});

export const PerNodeLayoutOptions = meta.story({
	args: graph(
		[
			["request", "auth"],
			["auth", "handler"],
			["auth", "audit"],
			["handler", "response"],
		],
		{
			nodeLayoutOptions: {
				audit: { "elk.layered.layering.layerConstraint": "LAST" },
			},
		},
	),
});
