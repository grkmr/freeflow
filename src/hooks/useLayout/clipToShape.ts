import type { Node } from "@xyflow/react";
import type { LayoutEdgeType } from "../../edges/edge";
import type { NodeShape, Position } from "../../types/FreeFlow";

type Box = { x: number; y: number; width: number; height: number };

type Clip = (point: Position, direction: Position) => Position;

const clipToEllipse =
	({ x, y, width, height }: Box): Clip =>
	(point, direction) => {
		const center = { x: x + width / 2, y: y + height / 2 };
		const rx = width / 2;
		const ry = height / 2;
		const px = (point.x - center.x) / rx;
		const py = (point.y - center.y) / ry;
		const dx = direction.x / rx;
		const dy = direction.y / ry;

		const a = dx * dx + dy * dy;
		const b = 2 * (px * dx + py * dy);
		const c = px * px + py * py - 1;

		if (c <= 0) return point;

		const discriminant = b * b - 4 * a * c;
		const t =
			a > 0 && discriminant >= 0
				? (-b - Math.sqrt(discriminant)) / (2 * a)
				: -1;

		if (t >= 0) {
			return { x: point.x + t * direction.x, y: point.y + t * direction.y };
		}

		const length = Math.hypot(px, py);
		return {
			x: center.x + (px / length) * rx,
			y: center.y + (py / length) * ry,
		};
	};

const clipToPolygon =
	(corners: Position[]) =>
	({ x, y, width, height }: Box): Clip => {
		const points = corners.map((corner) => ({
			x: x + corner.x * width,
			y: y + corner.y * height,
		}));

		return (point, direction) => {
			let nearest = Number.POSITIVE_INFINITY;
			points.forEach((from, index) => {
				const to = points[(index + 1) % points.length] as Position;
				const side = { x: to.x - from.x, y: to.y - from.y };
				const denominator = direction.x * side.y - direction.y * side.x;
				if (denominator === 0) return;

				const offset = { x: from.x - point.x, y: from.y - point.y };
				const t = (offset.x * side.y - offset.y * side.x) / denominator;
				const u =
					(offset.x * direction.y - offset.y * direction.x) / denominator;
				if (t >= 0 && u >= 0 && u <= 1) nearest = Math.min(nearest, t);
			});

			return Number.isFinite(nearest)
				? {
						x: point.x + nearest * direction.x,
						y: point.y + nearest * direction.y,
					}
				: point;
		};
	};

const SHAPE_OUTLINES = {
	diamond: [
		{ x: 0.5, y: 0 },
		{ x: 1, y: 0.5 },
		{ x: 0.5, y: 1 },
		{ x: 0, y: 0.5 },
	],
	triangle: [
		{ x: 0.5, y: 0 },
		{ x: 1, y: 1 },
		{ x: 0, y: 1 },
	],
	hexagon: [
		{ x: 0.25, y: 0 },
		{ x: 0.75, y: 0 },
		{ x: 1, y: 0.5 },
		{ x: 0.75, y: 1 },
		{ x: 0.25, y: 1 },
		{ x: 0, y: 0.5 },
	],
} as const satisfies Partial<Record<NodeShape, Position[]>>;

const SHAPE_CLIPS: Partial<Record<NodeShape, (box: Box) => Clip>> = {
	circle: clipToEllipse,
	diamond: clipToPolygon(SHAPE_OUTLINES.diamond),
	triangle: clipToPolygon(SHAPE_OUTLINES.triangle),
	hexagon: clipToPolygon(SHAPE_OUTLINES.hexagon),
};

const getClip = (node: Node): Clip | undefined => {
	const width = node.measured?.width;
	const height = node.measured?.height;
	const clipFor = SHAPE_CLIPS[node.data["shape"] as NodeShape];
	if (!width || !height || !clipFor) return undefined;
	return clipFor({ ...node.position, width, height });
};

const nextDistinct = (points: Position[], from: Position) =>
	points.find(({ x, y }) => x !== from.x || y !== from.y) ?? from;

export const clipEdgesToShapes = (
	edges: LayoutEdgeType[],
	nodes: Node[],
): LayoutEdgeType[] => {
	const clips = new Map<string, Clip>();
	for (const node of nodes) {
		const clip = getClip(node);
		if (clip) clips.set(node.id, clip);
	}
	if (clips.size === 0) return edges;

	return edges.map((edge) => {
		const route = edge.data?.route;
		const last = route?.segments.at(-1);
		if (!route || !last) return edge;

		const clipSource = clips.get(edge.source);
		const clipTarget = clips.get(edge.target);
		if (!clipSource && !clipTarget) return edge;

		const { start, segments } = route;
		const points = [
			start,
			...segments.flatMap((segment) =>
				segment.type === "cubic"
					? [segment.control1, segment.control2, segment.to]
					: [segment.to],
			),
		];
		const afterStart = nextDistinct(points, start);
		const beforeEnd = nextDistinct(points.toReversed(), last.to);

		return {
			...edge,
			data: {
				...edge.data,
				route: {
					...route,
					start: clipSource
						? clipSource(start, {
								x: start.x - afterStart.x,
								y: start.y - afterStart.y,
							})
						: start,
					segments: clipTarget
						? [
								...segments.slice(0, -1),
								{
									...last,
									to: clipTarget(last.to, {
										x: last.to.x - beforeEnd.x,
										y: last.to.y - beforeEnd.y,
									}),
								},
							]
						: segments,
				},
			},
		};
	});
};
