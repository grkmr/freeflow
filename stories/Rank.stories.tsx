import { useMemo } from "react";
import preview from "../.storybook/preview";
import type { LayoutEngine } from "../src";
import { Flow, graph } from "./flow";

type Ranks = Record<string, Record<string, string>>;

const ELK_FIRST = { "elk.layered.layering.layerConstraint": "FIRST" };
const ELK_LAST = { "elk.layered.layering.layerConstraint": "LAST" };

const RANKS: Record<LayoutEngine, Record<"none" | "ends" | "same", Ranks>> = {
	elk: { none: {}, ends: { c: ELK_FIRST, e: ELK_LAST }, same: {} },
	graphviz: {
		none: {},
		ends: { c: { rank: "min" }, e: { rank: "max" } },
		same: { d: { rank: "same:1" }, e: { rank: "same:1" } },
	},
	graphlay: {
		none: {},
		ends: { c: { rank: "first" }, e: { rank: "last" } },
		same: {},
	},
};

const RankFlow = ({
	engine,
	ranks,
}: {
	engine: LayoutEngine;
	ranks: "none" | "ends" | "same";
}) => {
	const { nodes, edges } = useMemo(() => {
		const laidOut = graph([
			["a", "b"],
			["b", "d"],
			["c", "d"],
			["a", "e"],
		]);
		return {
			...laidOut,
			nodes: laidOut.nodes.map((node) => ({
				...node,
				layoutOptions: RANKS[engine][ranks][node.id],
			})),
		};
	}, [engine, ranks]);
	return (
		<Flow key={engine} nodes={nodes} edges={edges} layoutEngine={engine} />
	);
};

const meta = preview.meta({
	title: "Layout/Rank",
	component: RankFlow,
	argTypes: {
		engine: { control: "select", options: ["elk", "graphviz", "graphlay"] },
		ranks: { control: "select", options: ["none", "ends", "same"] },
	},
	args: { engine: "elk", ranks: "ends" },
});

export const ElkWithout = meta.story({ args: { ranks: "none" } });
export const ElkEnds = meta.story({});
export const GraphvizWithout = meta.story({
	args: { engine: "graphviz", ranks: "none" },
});
export const GraphvizEnds = meta.story({ args: { engine: "graphviz" } });
export const GraphvizSame = meta.story({
	args: { engine: "graphviz", ranks: "same" },
});
export const GraphlayWithout = meta.story({
	args: { engine: "graphlay", ranks: "none" },
});
export const GraphlayEnds = meta.story({ args: { engine: "graphlay" } });
