import type { GraphlayLayoutOptions } from "../../types/FreeFlow";

export const DEFAULT_LAYOUT_OPTIONS = {
	elk: {
		"elk.algorithm": "layered",
		"elk.direction": "DOWN",
		"elk.edgeRouting": "SPLINES",
		"elk.spacing.nodeNode": "40",
		"elk.spacing.edgeNode": "20",
		"elk.spacing.edgeEdge": "15",
		"elk.spacing.nodeSelfLoop": "20",
		"elk.layered.spacing.nodeNodeBetweenLayers": "60",
		"elk.layered.spacing.edgeNodeBetweenLayers": "20",
		"elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
		"elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
	},
	graphviz: {
		rankdir: "TB",
		splines: "true",
		nodesep: "0.55",
		ranksep: "0.83",
		overlap: "false",
	},
	graphlay: {
		preset: "layered",
		direction: "topbottom",
	},
} as const satisfies {
	elk: Record<string, string>;
	graphviz: Record<string, string>;
	graphlay: GraphlayLayoutOptions;
};
