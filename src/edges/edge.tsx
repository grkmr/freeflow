import {
	BaseEdge,
	type Edge,
	EdgeLabelRenderer,
	type EdgeProps,
	Position as HandlePosition,
	type InternalNode,
	useEdgesStore,
	useInternalNode,
} from "@xyflow/react";
import { type MouseEvent, type ReactNode, useId } from "react";
import type { Position } from "../types/FreeFlow";
import styles from "./edge.module.css";
import { hasClickIcon, measureLabel } from "./labels";
import { EdgeMarker, type MarkerShape } from "./markers";
import {
	type EdgePath,
	getDistanceAlong,
	getLength,
	getPointAlong,
	toPolyline,
	toSvgPath,
} from "./paths";

export type EdgeLabelKind = "start" | "end" | "center";

export type EdgeRoute = EdgePath & {
	labels?: Partial<Record<EdgeLabelKind, Position>>;
};

export type LayoutEdgeType = Edge<
	{
		route?: EdgeRoute;
		startLabel?: ReactNode;
		endLabel?: ReactNode;
		onClick?: ((event: MouseEvent<Element>) => void) | undefined;
		clickIcon?: ReactNode;
		markerStart?: MarkerShape | undefined;
		markerEnd?: MarkerShape | undefined;
		layoutOptions?: Record<string, string> | undefined;
	},
	"layout"
>;

const DEFAULT_MARKER_COLOR = "var(--xy-edge-stroke, #b1b1b7)";

const InfoIcon = () => (
	<svg viewBox="0 0 12 12" aria-hidden="true">
		<circle cx="6" cy="6" r="5.5" fill="currentColor" />
		<rect x="5.25" y="5" width="1.5" height="4" rx="0.5" fill="#ffffff" />
		<circle cx="6" cy="3.4" r="0.85" fill="#ffffff" />
	</svg>
);

const END_LABEL_DISTANCE = 20;
const MIN_END_LABEL_DISTANCE = 14;

const getSelfLoopRoute = (node: InternalNode, index: number): EdgeRoute => {
	const { x, y } = node.internals.positionAbsolute;
	const width = node.measured.width ?? 0;
	const height = node.measured.height ?? 0;

	const right = x + width;
	const centerY = y + height / 2;
	const gap = Math.min(8 + index * 6, height / 2 - 2);
	const size = 30 + index * 15;

	return {
		start: { x: right, y: centerY - gap },
		segments: [
			{
				type: "cubic",
				control1: { x: right + size, y: centerY - gap - size },
				control2: { x: right + size, y: centerY + gap + size },
				to: { x: right, y: centerY + gap },
			},
		],
	};
};

const HANDLE_DIRECTIONS: Record<HandlePosition, Position> = {
	[HandlePosition.Top]: { x: 0, y: -1 },
	[HandlePosition.Bottom]: { x: 0, y: 1 },
	[HandlePosition.Left]: { x: -1, y: 0 },
	[HandlePosition.Right]: { x: 1, y: 0 },
};

const getHandleRoute = ({
	sourceX,
	sourceY,
	targetX,
	targetY,
	sourcePosition,
	targetPosition,
}: EdgeProps<LayoutEdgeType>): EdgeRoute => {
	const curvature = Math.max(
		25,
		Math.hypot(targetX - sourceX, targetY - sourceY) / 3,
	);
	const out = HANDLE_DIRECTIONS[sourcePosition];
	const into = HANDLE_DIRECTIONS[targetPosition];

	return {
		start: { x: sourceX, y: sourceY },
		segments: [
			{
				type: "cubic",
				control1: {
					x: sourceX + out.x * curvature,
					y: sourceY + out.y * curvature,
				},
				control2: {
					x: targetX + into.x * curvature,
					y: targetY + into.y * curvature,
				},
				to: { x: targetX, y: targetY },
			},
		],
	};
};

const overlapsNode = (
	center: Position,
	size: { width: number; height: number },
	node: InternalNode | undefined,
) => {
	if (!node) return false;
	const gap = 2;
	const { x, y } = node.internals.positionAbsolute;
	return (
		center.x + size.width / 2 + gap > x &&
		center.x - size.width / 2 - gap < x + (node.measured.width ?? 0) &&
		center.y + size.height / 2 + gap > y &&
		center.y - size.height / 2 - gap < y + (node.measured.height ?? 0)
	);
};

const EdgeLabel = ({
	x,
	y,
	onClick,
	fill,
	selected,
	children,
}: Position & {
	onClick?: ((event: MouseEvent<Element>) => void) | undefined;
	fill?: string | undefined;
	selected: boolean | undefined;
	children: ReactNode;
}) => {
	const style = {
		transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`,
		...(fill && { "--freeflow-label-fill": fill }),
	};
	const className = `nodrag nopan ${styles["label"]} ${fill ? styles["filled"] : ""} ${selected ? styles["aboveElevatedEdge"] : ""}`;

	return onClick ? (
		<button
			type="button"
			className={`${className} ${styles["clickable"]}`}
			style={style}
			onClick={onClick}
		>
			{children}
		</button>
	) : (
		<div className={className} style={style}>
			{children}
		</div>
	);
};

const isText = (content: ReactNode) =>
	typeof content === "string" || typeof content === "number";

export const LayoutEdge = ({ data, ...props }: EdgeProps<LayoutEdgeType>) => {
	const markerId = useId();
	const sourceNode = useInternalNode(props.source);
	const targetNode = useInternalNode(props.target);
	const isSelfLoop = props.source === props.target;

	const loopIndex = useEdgesStore((state) =>
		isSelfLoop
			? state.edges
					.filter(
						({ source, target }) =>
							source === props.source && target === props.source,
					)
					.findIndex(({ id }) => id === props.id)
			: 0,
	);

	const route =
		data?.route ??
		(isSelfLoop && sourceNode
			? getSelfLoopRoute(sourceNode, Math.max(0, loopIndex))
			: getHandleRoute(props));

	const edgePath = toSvgPath(route);

	const { label } = props;
	const { startLabel, endLabel, onClick } = data ?? {};
	const icon = hasClickIcon(data) ? (data?.clickIcon ?? <InfoIcon />) : null;
	const hasCenter = label != null || icon != null;
	const hasLabels = hasCenter || startLabel != null || endLabel != null;

	const polyline = hasLabels ? toPolyline(route) : [];
	const length = getLength(polyline);
	const minEndDistance = Math.min(MIN_END_LABEL_DISTANCE, length / 3);
	const labelAt = (
		kind: EdgeLabelKind,
		content: ReactNode,
		fallbackDistance: number,
	) => {
		const placed = route.labels?.[kind];
		let distance = placed
			? getDistanceAlong(polyline, placed)
			: fallbackDistance;
		if (kind === "center") return getPointAlong(polyline, distance).point;

		distance = Math.min(
			Math.max(distance, minEndDistance),
			length - minEndDistance,
		);

		const node = kind === "start" ? sourceNode : targetNode;
		const step = kind === "start" ? 2 : -2;
		const size = measureLabel(content);
		while (
			distance > 0 &&
			distance < length &&
			overlapsNode(getPointAlong(polyline, distance).point, size, node)
		) {
			distance += step;
		}
		return getPointAlong(polyline, distance).point;
	};
	const endDistance = Math.min(END_LABEL_DISTANCE, length / 3);

	const { id, style, interactionWidth } = props;
	const { markerStart, markerEnd } = data ?? {};
	const markerColor = style?.stroke ?? DEFAULT_MARKER_COLOR;
	const startMarkerId = `${markerId}-start`;
	const endMarkerId = `${markerId}-end`;
	const baseEdge = (
		<>
			{(markerStart || markerEnd) && (
				<defs>
					{markerStart && (
						<EdgeMarker
							id={startMarkerId}
							shape={markerStart}
							color={markerColor}
						/>
					)}
					{markerEnd && (
						<EdgeMarker
							id={endMarkerId}
							shape={markerEnd}
							color={markerColor}
						/>
					)}
				</defs>
			)}
			<BaseEdge
				id={id}
				path={edgePath}
				style={style}
				{...(markerStart && { markerStart: `url('#${startMarkerId}')` })}
				{...(markerEnd && { markerEnd: `url('#${endMarkerId}')` })}
				interactionWidth={interactionWidth ?? 20}
			/>
		</>
	);

	return (
		<>
			{onClick ? (
				<g className={styles["clickableEdge"]} onClick={onClick}>
					{baseEdge}
				</g>
			) : (
				baseEdge
			)}
			{hasLabels && (
				<EdgeLabelRenderer>
					{hasCenter && (
						<EdgeLabel
							{...labelAt("center", label, length / 2)}
							fill={isText(label) ? style?.stroke : undefined}
							onClick={onClick}
							selected={props.selected}
						>
							{label}
							{icon != null && <span className={styles["icon"]}>{icon}</span>}
						</EdgeLabel>
					)}
					{startLabel != null && (
						<EdgeLabel
							{...labelAt("start", startLabel, endDistance)}
							onClick={onClick}
							selected={props.selected}
						>
							{startLabel}
						</EdgeLabel>
					)}
					{endLabel != null && (
						<EdgeLabel
							{...labelAt("end", endLabel, length - endDistance)}
							onClick={onClick}
							selected={props.selected}
						>
							{endLabel}
						</EdgeLabel>
					)}
				</EdgeLabelRenderer>
			)}
		</>
	);
};
