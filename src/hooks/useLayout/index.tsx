import {
	type FitViewOptions,
	type Node,
	useNodesInitialized,
	useReactFlow,
} from "@xyflow/react";
import { useEffect, useEffectEvent } from "react";
import type { LayoutEdgeType } from "../../edges/edge";
import { clipEdgesToShapes } from "./clipToShape";
import { elkLayout } from "./engines/elk";
import { graphlayLayout } from "./engines/graphlay";
import { graphvizLayout } from "./engines/graphviz";

const LAYOUT_ENGINE_MAP = {
	elk: elkLayout,
	graphviz: graphvizLayout,
	graphlay: graphlayLayout,
};

export type LayoutEngine = keyof typeof LAYOUT_ENGINE_MAP;

type UseLayoutProps = {
	engine: LayoutEngine;
	nodes: Node[];
	edges: LayoutEdgeType[];
	layoutOptions?: Record<string, string> | undefined;
	fitViewAfterLayout?: boolean | undefined;
	fitViewOptions?: FitViewOptions | undefined;
};

export const useLayout = ({
	engine,
	nodes,
	edges,
	layoutOptions,
	fitViewAfterLayout,
	fitViewOptions,
}: UseLayoutProps) => {
	const { getNodes, setNodes, setEdges, fitView: fitViewport } = useReactFlow();
	const nodesInitialized = useNodesInitialized();

	const layoutFunction = LAYOUT_ENGINE_MAP[engine];

	const onLayout = useEffectEvent(() => {
		if (fitViewAfterLayout) fitViewport(fitViewOptions);
	});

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

		layoutFunction(merged, edges, layoutOptions).then((result) => {
			if (cancelled) return;
			setNodes(result.nodes);
			setEdges(clipEdgesToShapes(result.edges, result.nodes));
			onLayout();
		});

		return () => {
			cancelled = true;
		};
	}, [
		nodesInitialized,
		layoutFunction,
		nodes,
		edges,
		layoutOptions,
		getNodes,
		setNodes,
		setEdges,
	]);
};
