import { useState } from "react";
import preview from "../.storybook/preview";
import type { LayoutEngine } from "../src";
import { Flow, graph } from "./flow";

const { nodes, edges } = graph([
	["fetch", "parse"],
	["parse", "store"],
]);

const INVALID_OPTIONS: Record<LayoutEngine, Record<string, string>> = {
	elk: { "elk.algorithm": "no-such-algorithm" },
	graphviz: { layout: "no-such-layout" },
	graphlay: { direction: "down" },
};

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
				layoutEngine={engine}
				layoutOptions={INVALID_OPTIONS[engine]}
				onLayoutError={setError}
			/>
		</>
	);
};

const meta = preview.meta({
	title: "Layout/Errors",
	component: ErrorFlow,
	argTypes: {
		engine: { control: "select", options: ["elk", "graphviz", "graphlay"] },
	},
	args: { engine: "elk" },
});

export const Elk = meta.story({});
export const Graphviz = meta.story({ args: { engine: "graphviz" } });
export const Graphlay = meta.story({ args: { engine: "graphlay" } });
