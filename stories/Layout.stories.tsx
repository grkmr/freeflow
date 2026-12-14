import { useMemo, useState } from "react";
import preview from "../.storybook/preview";
import { Flow, graph } from "./flow";

const { nodes, edges } = graph(
	[
		["fetch", "parse"],
		["fetch", "cache"],
		["parse", "validate"],
		["parse", "enrich"],
		["cache", "enrich"],
		["validate", "transform"],
		["enrich", "transform"],
		["transform", "store"],
		["store", "notify"],
	],
	{ round: ["fetch", "notify"] },
);

type LayoutArgs = {
	algorithm: "layered" | "force" | "mrtree";
	direction: "DOWN" | "RIGHT" | "UP" | "LEFT";
	edgeRouting: "SPLINES" | "ORTHOGONAL" | "POLYLINE";
};

const LayoutFlow = ({ algorithm, direction, edgeRouting }: LayoutArgs) => {
	const layoutOptions = useMemo(
		() => ({
			"elk.algorithm": algorithm,
			"elk.direction": direction,
			"elk.edgeRouting": edgeRouting,
		}),
		[algorithm, direction, edgeRouting],
	);
	return <Flow nodes={nodes} edges={edges} layoutOptions={layoutOptions} />;
};

const meta = preview.meta({
	title: "Layout/ELK",
	component: LayoutFlow,
	argTypes: {
		algorithm: { control: "select", options: ["layered", "force", "mrtree"] },
		direction: { control: "select", options: ["DOWN", "RIGHT", "UP", "LEFT"] },
		edgeRouting: {
			control: "select",
			options: ["SPLINES", "ORTHOGONAL", "POLYLINE"],
		},
	},
	args: { algorithm: "layered", direction: "DOWN", edgeRouting: "SPLINES" },
});

export const Down = meta.story({});
export const Right = meta.story({ args: { direction: "RIGHT" } });
export const Orthogonal = meta.story({ args: { edgeRouting: "ORTHOGONAL" } });
export const Polyline = meta.story({ args: { edgeRouting: "POLYLINE" } });
export const Force = meta.story({ args: { algorithm: "force" } });
export const Tree = meta.story({ args: { algorithm: "mrtree" } });

const InlineOptionsFlow = () => {
	const [renders, setRenders] = useState(0);
	return (
		<>
			<button
				type="button"
				className="rerender"
				onClick={() => setRenders((count) => count + 1)}
			>
				Re-render ({renders})
			</button>
			<Flow
				nodes={nodes}
				edges={edges}
				layoutOptions={{ "elk.direction": "RIGHT" }}
			/>
		</>
	);
};

export const InlineOptions = meta.story({
	render: () => <InlineOptionsFlow />,
});
