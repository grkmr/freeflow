import {
	type FitViewOptions,
	type Node,
	useNodesInitialized,
	useReactFlow,
} from "@xyflow/react";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import type { LayoutEdgeType } from "../../edges/edge";
import type { LayoutSettings } from "../../types/FreeFlow";
import { clipEdgesToShapes } from "./clipToShape";
import { DEFAULT_LAYOUT_OPTIONS } from "./config";
import { elkLayout } from "./engines/elk";
import { graphlayLayout } from "./engines/graphlay";
import { graphvizLayout } from "./engines/graphviz";

export type LayoutEngine = NonNullable<LayoutSettings["layoutEngine"]>;

const runLayout = (
	nodes: Node[],
	edges: LayoutEdgeType[],
	layout: LayoutSettings,
) => {
	switch (layout.layoutEngine) {
		case "graphviz":
			return graphvizLayout(
				nodes,
				edges,
				layout.layoutOptions ?? DEFAULT_LAYOUT_OPTIONS.graphviz,
			);
		case "graphlay":
			return graphlayLayout(
				nodes,
				edges,
				layout.layoutOptions ?? DEFAULT_LAYOUT_OPTIONS.graphlay,
			);
		default:
			return elkLayout(
				nodes,
				edges,
				layout.layoutOptions ?? DEFAULT_LAYOUT_OPTIONS.elk,
			);
	}
};

type UseLayoutProps = {
	layout: LayoutSettings;
	nodes: Node[];
	edges: LayoutEdgeType[];
	fitViewAfterLayout?: boolean | undefined;
	fitViewOptions?: FitViewOptions | undefined;
	onLayoutError?: ((error: Error) => void) | undefined;
	onLayoutLoading?: ((loading: boolean) => void) | undefined;
};

const toError = (error: unknown) =>
	error instanceof Error ? error : new Error(String(error));

export const useLayout = ({
	layout,
	nodes,
	edges,
	fitViewAfterLayout,
	fitViewOptions,
	onLayoutError = console.error,
	onLayoutLoading,
}: UseLayoutProps) => {
	const { getNodes, setNodes, setEdges, fitView: fitViewport } = useReactFlow();
	const nodesInitialized = useNodesInitialized();
	const [settled, setSettled] = useState<{
		nodes: Node[];
		edges: LayoutEdgeType[];
		layout: LayoutSettings;
	}>();

	const layoutKey = JSON.stringify(layout);
	const stableLayout = useMemo(
		() => JSON.parse(layoutKey) as LayoutSettings,
		[layoutKey],
	);

	const onLayout = useEffectEvent(() => {
		if (fitViewAfterLayout) fitViewport(fitViewOptions);
	});

	const onError = useEffectEvent((error: unknown) => {
		onLayoutError(toError(error));
	});

	const loading =
		nodes.length > 0 &&
		(settled?.nodes !== nodes ||
			settled.edges !== edges ||
			settled.layout !== stableLayout);

	const onLoading = useEffectEvent((value: boolean) => {
		onLayoutLoading?.(value);
	});

	useEffect(() => {
		onLoading(loading);
	}, [loading]);

	useEffect(() => {
		if (!nodesInitialized) return;

		const current = new Map(getNodes().map((node) => [node.id, node]));
		const merged = nodes.map((node) => {
			const previous = current.get(node.id);
			return previous
				? {
						...node,
						position: previous.position,
						...(previous.measured && { measured: previous.measured }),
					}
				: node;
		});

		if (merged.some((node) => node.measured?.width === undefined)) {
			setNodes(merged);
			return;
		}

		let cancelled = false;

		runLayout(merged, edges, stableLayout).then(
			(result) => {
				if (cancelled) return;
				setNodes(result.nodes);
				setEdges(clipEdgesToShapes(result.edges, result.nodes));
				setSettled({ nodes, edges, layout: stableLayout });
				onLayout();
			},
			(error) => {
				if (cancelled) return;
				onError(error);
				setSettled({ nodes, edges, layout: stableLayout });
			},
		);

		return () => {
			cancelled = true;
		};
	}, [
		nodesInitialized,
		stableLayout,
		nodes,
		edges,
		getNodes,
		setNodes,
		setEdges,
	]);
};
