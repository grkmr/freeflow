import type { NodeProps, NodeTypes } from "@xyflow/react";
import type {
	CircleNode,
	RectangleNode as RectangleBase,
	ShapeNode,
} from "../src";

type LabelData = { label: string };

export type RoundNode = CircleNode<LabelData, "round">;
export type RectangleNode = RectangleBase<LabelData, "rectangle">;
export type PolygonShape = "diamond" | "triangle" | "hexagon";
export type PolygonNode = ShapeNode<PolygonShape, LabelData, "polygon">;

export const RoundNode = ({ data }: NodeProps<RoundNode>) => (
	<div className="node node-round">{data.label}</div>
);

export const RectangleNode = ({ data }: NodeProps<RectangleNode>) => (
	<div className="node node-rectangle">{data.label}</div>
);

export const PolygonNode = ({ data }: NodeProps<PolygonNode>) => (
	<div className={`node node-polygon node-${data.shape}`}>{data.label}</div>
);

export const NODE_TYPES = {
	round: RoundNode,
	rectangle: RectangleNode,
	polygon: PolygonNode,
} as const satisfies NodeTypes;
