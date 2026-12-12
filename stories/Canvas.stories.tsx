import { ControlButton, Controls } from "@xyflow/react";
import preview from "../.storybook/preview";
import { BareFlow, graph } from "./flow";

const meta = preview.meta({
	title: "Canvas",
	component: BareFlow,
	argTypes: {
		nodes: { table: { disable: true } },
		edges: { table: { disable: true } },
	},
});

const pipeline = graph([
	["fetch", "parse"],
	["parse", "store"],
	["parse", "index"],
]);

export const CustomControls = meta.story({
	args: {
		...pipeline,
		children: (
			<Controls showInteractive={false}>
				<ControlButton title="Download" aria-label="Download">
					⤓
				</ControlButton>
			</Controls>
		),
	},
});

export const Default = meta.story({ args: pipeline });
