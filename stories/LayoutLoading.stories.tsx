import { useMemo, useState } from "react";
import preview from "../.storybook/preview";
import type { LayoutEngine } from "../src";
import { Flow, graph } from "./flow";

const base: [string, string][] = [
	["fetch", "parse"],
	["fetch", "cache"],
	["parse", "store"],
	["cache", "store"],
];

const LoadingFlow = ({
	engine,
	empty,
}: {
	engine: LayoutEngine;
	empty: boolean;
}) => {
	const [loading, setLoading] = useState<boolean>();
	const [calls, setCalls] = useState<boolean[]>([]);
	const [extra, setExtra] = useState(0);
	const { nodes, edges } = useMemo(
		() =>
			empty
				? graph([])
				: graph([
						...base,
						...Array.from({ length: extra }, (_, index): [string, string] => [
							"store",
							`step${index + 1}`,
						]),
					]),
		[empty, extra],
	);
	const onLayoutLoading = (value: boolean) => {
		setLoading(value);
		setCalls((previous) => [...previous, value]);
	};
	return (
		<>
			<div className="loading-panel">
				<button type="button" onClick={() => setExtra((count) => count + 1)}>
					Add node
				</button>
				<output aria-label="onLayoutLoading calls">{calls.join(" ")}</output>
			</div>
			{loading && (
				<output aria-label="Layout loading" className="loading-overlay">
					Laying out…
				</output>
			)}
			<Flow
				nodes={nodes}
				edges={edges}
				layoutEngine={engine}
				onLayoutLoading={onLayoutLoading}
			/>
		</>
	);
};

const meta = preview.meta({
	title: "Layout/Loading",
	component: LoadingFlow,
	argTypes: {
		engine: { control: "select", options: ["elk", "graphviz", "graphlay"] },
	},
	args: { engine: "graphviz", empty: false },
});

export const Overlay = meta.story({});
export const Empty = meta.story({
	args: { empty: true },
	tags: ["no-layout"],
});
