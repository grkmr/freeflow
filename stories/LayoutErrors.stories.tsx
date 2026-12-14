import { useState } from "react";
import preview from "../.storybook/preview";
import type { LayoutEngine, LayoutSettings } from "../src";
import { Flow, graph } from "./flow";

const { nodes, edges } = graph([
	["fetch", "parse"],
	["parse", "store"],
]);

const INVALID_SETTINGS = {
	elk: {
		layoutEngine: "elk",
		layoutOptions: { "elk.algorithm": "no-such-algorithm" },
	},
	graphviz: {
		layoutEngine: "graphviz",
		layoutOptions: { layout: "no-such-layout" },
	},
	graphlay: {
		layoutEngine: "graphlay",
		layoutOptions: { limits: { max_nodes: 1 } },
	},
} satisfies Record<LayoutEngine, LayoutSettings>;

const ErrorFlow = ({ engine }: { engine: LayoutEngine }) => {
	const [error, setError] = useState<Error>();
	return (
		<>
			{error && (
				<p role="alert" className="layout-error">
					{error.message}
				</p>
			)}
			<Flow
				nodes={nodes}
				edges={edges}
				{...INVALID_SETTINGS[engine]}
				onLayoutError={setError}
			/>
		</>
	);
};

const meta = preview.meta({
	title: "Layout/Errors",
	component: ErrorFlow,
	tags: ["layout-fails"],
	argTypes: {
		engine: { control: "select", options: ["elk", "graphviz", "graphlay"] },
	},
	args: { engine: "elk" },
});

export const Elk = meta.story({});
export const Graphviz = meta.story({ args: { engine: "graphviz" } });
export const Graphlay = meta.story({ args: { engine: "graphlay" } });
