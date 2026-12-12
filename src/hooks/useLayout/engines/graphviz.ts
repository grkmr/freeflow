import type { Engine, Graphviz } from "@hpcc-js/wasm-graphviz";
import type { Node } from "@xyflow/react";
import type {
	EdgeLabelKind,
	EdgeRoute,
	LayoutEdgeType,
} from "../../../edges/edge";
import { getLabels } from "../../../edges/labels";
import { cubics, lines } from "../../../edges/paths";
import type { FreeFlowNode, Position } from "../../../types/FreeFlow";

type GraphvizJson = {
	bb: string;
	objects?: { name: string; pos?: string }[];
	edges?: {
		_gvid: number;
		pos?: string;
		lp?: string;
		tail_lp?: string;
		head_lp?: string;
	}[];
};

const LABEL_ATTRIBUTES: Record<
	EdgeLabelKind,
	{ input: string; output: "lp" | "tail_lp" | "head_lp" }
> = {
	start: { input: "taillabel", output: "tail_lp" },
	end: { input: "headlabel", output: "head_lp" },
	center: { input: "label", output: "lp" },
};

const POINTS_PER_INCH = 72;

let graphviz: Promise<Graphviz> | undefined;

const loadGraphviz = () =>
	(graphviz ??= import("@hpcc-js/wasm-graphviz").then(({ Graphviz }) =>
		Graphviz.load(),
	));

const quote = (value: string) => `"${value.replace(/[\\"]/g, "\\$&")}"`;

const attributes = (entries: Record<string, string | number>) =>
	Object.entries(entries)
		.map(([key, value]) => `${quote(key)}=${quote(String(value))}`)
		.join(", ");

const sizedLabel = ({ width, height }: { width: number; height: number }) =>
	`<<TABLE BORDER="0" CELLBORDER="0" CELLSPACING="0" CELLPADDING="0"><TR><TD FIXEDSIZE="TRUE" WIDTH="${Math.ceil(width)}" HEIGHT="${Math.ceil(height)}"></TD></TR></TABLE>>`;

export const graphvizLayout = async (
	nodes: Node[],
	edges: LayoutEdgeType[],
	layoutOptions: Record<string, string> = {},
) => {
	const { layout = "dot", ...graphAttributes } = layoutOptions;
	const rankAxis = ["LR", "RL"].includes(graphAttributes["rankdir"] ?? "")
		? "width"
		: "height";
	const names = new Map(nodes.map(({ id }, index) => [id, `n${index}`]));
	const laidOutEdges = edges.filter(
		({ source, target }) => names.has(source) && names.has(target),
	);

	const dot = [
		"digraph {",
		`graph [${attributes(graphAttributes)}];`,
		`node [${attributes({ shape: "box", fixedsize: "true", label: "" })}];`,
		`edge [${attributes({ dir: "none" })}];`,
		...(nodes as FreeFlowNode[]).map(
			({ id, measured, layoutOptions }) =>
				`${names.get(id)} [${attributes({
					width: (measured?.width ?? 0) / POINTS_PER_INCH,
					height: (measured?.height ?? 0) / POINTS_PER_INCH,
					...layoutOptions,
				})}];`,
		),
		...laidOutEdges.map((edge) => {
			const labels = getLabels(edge);
			const sizes = new Map(labels.map(([kind, , size]) => [kind, size]));
			const reserved = labels.reduce(
				(sum, [, , size]) => sum + size[rankAxis],
				0,
			);
			if (labels.length > 0) {
				sizes.set("center", {
					width: 0,
					height: 0,
					...sizes.get("center"),
					[rankAxis]: reserved,
				});
			}
			const labelAttributes = [...sizes].map(
				([kind, size]) => `${LABEL_ATTRIBUTES[kind].input}=${sizedLabel(size)}`,
			);
			return `${names.get(edge.source)} -> ${names.get(edge.target)} [${labelAttributes.join(", ")}];`;
		}),
		"}",
	].join("\n");

	const json: GraphvizJson = JSON.parse(
		(await loadGraphviz()).layout(dot, "json", layout as Engine),
	);

	const top = Number(json.bb.split(",")[3]);
	const toPosition = (pos: string): Position => {
		const [x, y] = pos.split(",").map(Number);
		return { x: x ?? 0, y: top - (y ?? 0) };
	};

	const centers = new Map(
		json.objects?.flatMap(({ name, pos }) =>
			pos ? [[name, toPosition(pos)]] : [],
		),
	);

	const routes = new Map<string, EdgeRoute>();
	for (const { _gvid, pos, ...placed } of json.edges ?? []) {
		const edge = laidOutEdges[_gvid];
		const [start, ...points] = (pos?.split(";")[0] ?? "")
			.split(" ")
			.filter(Boolean)
			.map(toPosition);
		if (!edge || !start || points.length === 0) continue;

		const labels: NonNullable<EdgeRoute["labels"]> = {};
		for (const [kind] of getLabels(edge)) {
			const center = placed[LABEL_ATTRIBUTES[kind].output];
			if (center) labels[kind] = toPosition(center);
		}

		routes.set(edge.id, {
			start,
			segments: cubics(points) ?? lines(points),
			labels,
		});
	}

	return {
		nodes: nodes.map<Node>((node) => {
			const center = centers.get(names.get(node.id) ?? "");
			if (!center) return node;
			return {
				...node,
				position: {
					x: center.x - (node.measured?.width ?? 0) / 2,
					y: center.y - (node.measured?.height ?? 0) / 2,
				},
			};
		}),

		edges: edges.map<LayoutEdgeType>((edge) => {
			const route = routes.get(edge.id);
			const { route: _previousRoute, ...data } = edge.data ?? {};
			return {
				...edge,
				type: "layout",
				data: route ? { ...data, route } : data,
			};
		}),
	};
};
