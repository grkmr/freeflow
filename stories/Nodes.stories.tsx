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

export const PolygonShapes = meta.story({
	args: graph(
		[
			["a", "diamond"],
			["b", "diamond"],
			["c", "diamond"],
			["diamond", "triangle"],
			["diamond", "hexagon"],
			["diamond", "x"],
			["a", "triangle"],
			["c", "hexagon"],
			["triangle", "y"],
			["triangle", "z"],
			["hexagon", "y"],
			["hexagon", "z"],
		],
		{
			polygons: {
				diamond: "diamond",
				triangle: "triangle",
				hexagon: "hexagon",
			},
		},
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
