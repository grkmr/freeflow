import type { Position } from "../types/FreeFlow";

export type PathSegment =
	| { type: "line"; to: Position }
	| { type: "cubic"; control1: Position; control2: Position; to: Position };

export type EdgePath = { start: Position; segments: PathSegment[] };

export const lines = (points: Position[]): PathSegment[] =>
	points.map((to) => ({ type: "line", to }));

export const cubics = (points: Position[]): PathSegment[] | undefined => {
	if (points.length % 3 !== 0) return undefined;
	const segments: PathSegment[] = [];
	for (let i = 0; i < points.length; i += 3) {
		const [control1, control2, to] = points.slice(i, i + 3) as [
			Position,
			Position,
			Position,
		];
		segments.push({ type: "cubic", control1, control2, to });
	}
	return segments;
};

const toCommand = (segment: PathSegment) =>
	segment.type === "line"
		? `L ${segment.to.x} ${segment.to.y}`
		: `C ${segment.control1.x} ${segment.control1.y} ${segment.control2.x} ${segment.control2.y} ${segment.to.x} ${segment.to.y}`;

export const toSvgPath = ({ start, segments }: EdgePath) =>
	[`M ${start.x} ${start.y}`, ...segments.map(toCommand)].join(" ");

export const toPolyline = (
	{ start, segments }: EdgePath,
	samplesPerCurve = 16,
): Position[] => {
	const polylinePoints = [start];
	let from = start;
	for (const segment of segments) {
		if (segment.type === "line") {
			polylinePoints.push(segment.to);
		} else {
			const { control1: c1, control2: c2, to } = segment;
			for (let step = 1; step <= samplesPerCurve; step++) {
				const t = step / samplesPerCurve;
				const u = 1 - t;
				const a = u * u * u;
				const b = 3 * u * u * t;
				const c = 3 * u * t * t;
				const d = t * t * t;
				polylinePoints.push({
					x: a * from.x + b * c1.x + c * c2.x + d * to.x,
					y: a * from.y + b * c1.y + c * c2.y + d * to.y,
				});
			}
		}
		from = segment.to;
	}
	return polylinePoints;
};

export const getLength = (polyline: Position[]) =>
	polyline.reduce(
		(length, point, i) =>
			i === 0
				? 0
				: length +
					Math.hypot(
						point.x - (polyline[i - 1] as Position).x,
						point.y - (polyline[i - 1] as Position).y,
					),
		0,
	);

export const getPointAlong = (polyline: Position[], distance: number) => {
	let remaining = Math.max(0, distance);
	for (let i = 1; i < polyline.length; i++) {
		const from = polyline[i - 1] as Position;
		const to = polyline[i] as Position;
		const length = Math.hypot(to.x - from.x, to.y - from.y);
		if (length === 0) continue;

		const direction = {
			x: (to.x - from.x) / length,
			y: (to.y - from.y) / length,
		};
		if (remaining <= length || i === polyline.length - 1) {
			const t = Math.min(remaining, length);
			return {
				point: { x: from.x + direction.x * t, y: from.y + direction.y * t },
				direction,
			};
		}
		remaining -= length;
	}
	return { point: polyline[0] ?? { x: 0, y: 0 }, direction: { x: 1, y: 0 } };
};

export const getDistanceAlong = (polyline: Position[], target: Position) => {
	let best = { distanceToLine: Number.POSITIVE_INFINITY, along: 0 };
	let travelled = 0;
	for (let i = 1; i < polyline.length; i++) {
		const from = polyline[i - 1] as Position;
		const to = polyline[i] as Position;
		const dx = to.x - from.x;
		const dy = to.y - from.y;
		const lengthSquared = dx * dx + dy * dy;
		const length = Math.sqrt(lengthSquared);
		if (length === 0) continue;

		const t = Math.max(
			0,
			Math.min(
				1,
				((target.x - from.x) * dx + (target.y - from.y) * dy) / lengthSquared,
			),
		);
		const distanceToLine = Math.hypot(
			from.x + dx * t - target.x,
			from.y + dy * t - target.y,
		);
		if (distanceToLine < best.distanceToLine) {
			best = { distanceToLine, along: travelled + t * length };
		}
		travelled += length;
	}
	return best.along;
};
