import type { Engine, Graphviz } from "@hpcc-js/wasm-graphviz";
import type { Node } from "@xyflow/react";
import type { EdgeRoute, LayoutEdgeType } from "../../../edges/edge";
import { getLabels } from "../../../edges/labels";
import {
	cubics,
	getLength,
	getPointAlong,
	lines,
	toPolyline,
} from "../../../edges/paths";
import type { FreeFlowNode, Position } from "../../../types/FreeFlow";

type GraphvizJson = {
	bb: string;
	objects?: { name: string; pos?: string }[];
	edges?: {
		id?: string;
		pos?: string;
		lp?: string;
	}[];
};

const POINTS_PER_INCH = 72;
const LABEL_GAP = 20;
const END_LABEL_OFFSET = 12;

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

const rankGroups = (nodes: FreeFlowNode[]) => {
	const groups = new Map<string, string[]>();
	for (const { id, layoutOptions } of nodes) {
		const rank = layoutOptions?.["rank"];
		if (rank) groups.set(rank, [...(groups.get(rank) ?? []), id]);
	}
	return groups;
};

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
	const edgesByGraphvizId = new Map(
		laidOutEdges.map((edge, index) => [`e${index}`, edge]),
	);

	const dot = [
		"digraph {",
		`graph [${attributes(graphAttributes)}];`,
		`node [${attributes({ shape: "box", fixedsize: "true", label: "" })}];`,
		`edge [${attributes({ dir: "none" })}];`,
		...(nodes as FreeFlowNode[]).map(({ id, measured, layoutOptions }) => {
			const { rank: _rank, ...nodeAttributes } = layoutOptions ?? {};
			return `${names.get(id)} [${attributes({
				width: (measured?.width ?? 0) / POINTS_PER_INCH,
				height: (measured?.height ?? 0) / POINTS_PER_INCH,
				...nodeAttributes,
			})}];`;
		}),
		...[...rankGroups(nodes as FreeFlowNode[])].map(
			([rank, ids]) =>
				`{ rank=${rank.split(":")[0]}; ${ids.map((id) => names.get(id)).join("; ")}; }`,
		),
		...[...edgesByGraphvizId].map(([id, edge]) => {
			const labels = getLabels(edge);
			const arrow = `${names.get(edge.source)} -> ${names.get(edge.target)}`;
			const edgeAttributes = { ...edge.data?.layoutOptions, id };
			if (labels.length === 0) {
				return `${arrow} [${attributes(edgeAttributes)}];`;
			}
			const center = labels.find(([kind]) => kind === "center")?.[2];
			const reserved = labels.reduce(
				(sum, [, , size]) => sum + size[rankAxis] + LABEL_GAP,
				LABEL_GAP,
			);
			return `${arrow} [${attributes({ len: 1 + reserved / POINTS_PER_INCH, ...edgeAttributes })}, label=${sizedLabel({ width: 0, height: 0, ...center, [rankAxis]: reserved })}];`;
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
	for (const { id, pos, lp } of json.edges ?? []) {
		const edge = edgesByGraphvizId.get(id ?? "");
		const [start, ...points] = (pos?.split(";")[0] ?? "")
			.split(" ")
			.filter(Boolean)
			.map(toPosition);
		if (!edge || !start || points.length === 0) continue;

		const path = { start, segments: cubics(points) ?? lines(points) };
		const polyline = toPolyline(path);
		const length = getLength(polyline);
		const labels: NonNullable<EdgeRoute["labels"]> = {};
		for (const [kind, , size] of getLabels(edge)) {
			if (kind === "center") {
				if (lp) labels.center = toPosition(lp);
				continue;
			}
			const offset = END_LABEL_OFFSET + size[rankAxis] / 2;
			labels[kind] = getPointAlong(
				polyline,
				kind === "start" ? offset : length - offset,
			).point;
		}

		routes.set(edge.id, { ...path, labels });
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
