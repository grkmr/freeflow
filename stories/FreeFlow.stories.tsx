import {
	type MouseEvent,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import preview from "../.storybook/preview";
import { FreeFlow } from "../src";
import {
	type Graph,
	huge,
	large,
	pipeline,
	shop,
	STORY_MARKERS,
	type StoryEdge,
} from "./graphs";
import { NODE_TYPES } from "./nodes";

const BASE_OPTIONS = {
	"elk.algorithm": "layered",
	"elk.direction": "DOWN",
	"elk.spacing.nodeNode": "40",
	"elk.spacing.nodeSelfLoop": "20",
	"elk.layered.spacing.nodeNodeBetweenLayers": "60",
};

const LAYOUT_PRESETS = {
	"Splines (down)": { ...BASE_OPTIONS, "elk.edgeRouting": "SPLINES" },
	"Orthogonal (down)": { ...BASE_OPTIONS, "elk.edgeRouting": "ORTHOGONAL" },
	"Polyline (down)": { ...BASE_OPTIONS, "elk.edgeRouting": "POLYLINE" },
	"Splines (right)": {
		...BASE_OPTIONS,
		"elk.direction": "RIGHT",
		"elk.edgeRouting": "SPLINES",
	},
	"Orthogonal (right)": {
		...BASE_OPTIONS,
		"elk.direction": "RIGHT",
		"elk.edgeRouting": "ORTHOGONAL",
	},
	"Force (straight)": { "elk.algorithm": "force" },
	"Tree (mrtree)": { "elk.algorithm": "mrtree" },
} satisfies Record<string, Record<string, string>>;

type OpenEdge = { edge: StoryEdge; x: number; y: number };

const getAnchor = (event: MouseEvent<Element>) => {
	if (event.detail > 0) return { x: event.clientX, y: event.clientY };
	const rect = event.currentTarget.getBoundingClientRect();
	return { x: rect.right, y: rect.bottom };
};

const POPOVER_OFFSET = 10;

const EdgePopover = ({
	open: { edge, x, y },
	onClose,
}: {
	open: OpenEdge;
	onClose: () => void;
}) => {
	const ref = useRef<HTMLDialogElement>(null);
	const [position, setPosition] = useState({ left: x, top: y });

	useLayoutEffect(() => {
		const { width, height } = ref.current?.getBoundingClientRect() ?? {
			width: 0,
			height: 0,
		};
		const fitsRight = x + POPOVER_OFFSET + width < window.innerWidth;
		const fitsBelow = y + POPOVER_OFFSET + height < window.innerHeight;
		setPosition({
			left: fitsRight ? x + POPOVER_OFFSET : x - POPOVER_OFFSET - width,
			top: fitsBelow ? y + POPOVER_OFFSET : y - POPOVER_OFFSET - height,
		});
		ref.current?.focus();
	}, [x, y]);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
		};
		const onPointerDown = (event: PointerEvent) => {
			if (!ref.current?.contains(event.target as Node)) onClose();
		};
		document.addEventListener("keydown", onKeyDown);
		document.addEventListener("pointerdown", onPointerDown);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("pointerdown", onPointerDown);
		};
	}, [onClose]);

	return (
		<dialog
			open
			ref={ref}
			className="edge-popover"
			aria-label={`${edge.source} to ${edge.target}`}
			tabIndex={-1}
			style={position}
		>
			<h2>
				{edge.source} → {edge.target}
			</h2>
			<p>{edge.description}</p>
		</dialog>
	);
};

const GraphStory = ({
	graph: { nodes, edges: graphEdges },
	layout,
}: {
	graph: Graph;
	layout: keyof typeof LAYOUT_PRESETS;
}) => {
	const [openEdge, setOpenEdge] = useState<OpenEdge>();
	const closePopover = useCallback(() => setOpenEdge(undefined), []);

	const edges = useMemo(
		() =>
			graphEdges.map((edge) =>
				edge.description
					? {
							...edge,
							onClick: (_: unknown, event: MouseEvent<Element>) =>
								setOpenEdge({ edge, ...getAnchor(event) }),
						}
					: edge,
			),
		[graphEdges],
	);

	return (
		<div style={{ height: "100vh", width: "100%" }}>
			<FreeFlow
				nodes={nodes}
				nodeTypes={NODE_TYPES}
				edges={edges}
				markers={STORY_MARKERS}
				layoutOptions={LAYOUT_PRESETS[layout]}
				onMoveStart={closePopover}
			/>
			{openEdge && <EdgePopover open={openEdge} onClose={closePopover} />}
		</div>
	);
};

const meta = preview.meta({
	title: "FreeFlow",
	component: GraphStory,
	argTypes: {
		graph: { table: { disable: true } },
		layout: { control: "select", options: Object.keys(LAYOUT_PRESETS) },
	},
	args: { layout: "Splines (down)" },
});

export const Pipeline = meta.story({ args: { graph: pipeline } });
export const Shop = meta.story({ args: { graph: shop } });
export const GeneratedLarge = meta.story({ args: { graph: large } });
export const GeneratedHuge = meta.story({ args: { graph: huge } });
