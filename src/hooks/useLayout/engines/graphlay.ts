import type { Node } from "@xyflow/react";
import type { LayoutRequest, Preset } from "graphlay";
import type { LayoutEdgeType } from "../../../edges/edge";
import { hasClickIcon, measureCenterLabel } from "../../../edges/labels";
import { lines } from "../../../edges/paths";
import type { FreeFlowNode } from "../../../types/FreeFlow";

type OptionTree = { [key: string]: OptionValue };
type OptionValue = string | number | boolean | OptionTree;

const parseValue = (value: string): OptionValue => {
	if (value === "true" || value === "false") return value === "true";
	const number = Number(value);
	return value.trim() !== "" && Number.isFinite(number) ? number : value;
};

const toOptionTree = (options: Record<string, string> = {}) => {
	const tree: OptionTree = {};
	for (const [path, value] of Object.entries(options)) {
		const keys = path.split(".");
		const leaf = keys.pop() as string;
		let branch = tree;
		for (const key of keys) {
			const next = branch[key];
			branch = typeof next === "object" ? next : (branch[key] = {});
		}
		branch[leaf] = parseValue(value);
	}
	return tree;
};

const centerLabelSize = (edge: LayoutEdgeType) => {
	const hasIcon = hasClickIcon(edge.data);
	return edge.label != null || hasIcon
		? measureCenterLabel(edge.label, hasIcon)
		: undefined;
};

export const graphlayLayout = async (
	nodes: Node[],
	edges: LayoutEdgeType[],
	layoutOptions: Record<string, string> = {},
) => {
	const { layout } = await import("graphlay");
	const { preset = "layered", ...options } = layoutOptions;

	const indices = new Map(nodes.map(({ id }, index) => [id, index]));
	const laidOutEdges = edges.filter(
		({ source, target }) => indices.has(source) && indices.has(target),
	);
	const labelSizes = new Map(
		laidOutEdges.map((edge) => [edge.id, centerLabelSize(edge)]),
	);

	const request = {
		preset: preset as Preset,
		options: toOptionTree(options),
		graph: {
			nodes: (nodes as FreeFlowNode[]).map(
				({ id, measured, data, layoutOptions }) => ({
					key: id,
					size: { width: measured?.width ?? 0, height: measured?.height ?? 0 },
					shape: data.shape === "circle" ? "ellipse" : "box",
					...toOptionTree(layoutOptions),
				}),
			),
			edges: laidOutEdges.map(({ id, source, target }) => {
				const labelSize = labelSizes.get(id);
				return {
					source: indices.get(source),
					target: indices.get(target),
					...(labelSize && { label_size: labelSize }),
				};
			}),
		},
	} as LayoutRequest;
	const drawing = await layout(request);

	const routes = new Map(
		laidOutEdges.map(({ id }, index) => [id, drawing.edges[index]]),
	);

	return {
		nodes: nodes.map<Node>((node, index) => {
			const placement = drawing.nodes[index];
			if (!placement) return node;
			const { center, size } = placement;
			return {
				...node,
				position: {
					x: center.x - size.width / 2,
					y: center.y - size.height / 2,
				},
			};
		}),

		edges: edges.map<LayoutEdgeType>((edge) => {
			const { route: _previousRoute, ...data } = edge.data ?? {};
			const routed = routes.get(edge.id);
			const [start, ...points] = routed?.points ?? [];
			if (!start) return { ...edge, type: "layout", data };

			const anchor = labelSizes.get(edge.id) && routed?.label_anchor;
			return {
				...edge,
				type: "layout",
				data: {
					...data,
					route: {
						start,
						segments: lines(points),
						labels: anchor ? { center: anchor } : {},
					},
				},
			};
		}),
	};
};
