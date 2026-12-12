import type { EdgeMarkerType, Node } from "@xyflow/react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import type { ColoredMarker } from "../edges/markers";

export type Position = {
	x: number;
	y: number;
};

export type EdgeType = {
	id: string;
	source: string;
	target: string;
	style?: CSSProperties;
	animated?: boolean;
	markerStart?: EdgeMarkerType | ColoredMarker;
	markerEnd?: EdgeMarkerType | ColoredMarker;
	label?: ReactNode;
	startLabel?: ReactNode;
	endLabel?: ReactNode;
	onClick?: ((edge: EdgeType, event: MouseEvent<Element>) => void) | undefined;
	clickIcon?: ReactNode;
};

export type NodeShape = "rectangle" | "circle";

type NodeData = Record<string, unknown>;

type NodeLayout = { layoutOptions?: Record<string, string> | undefined };

export type RectangleNode<
	Data extends NodeData = NodeData,
	Type extends string | undefined = string | undefined,
> = Node<Data & { shape: "rectangle" }, Type> & NodeLayout;

export type CircleNode<
	Data extends NodeData = NodeData,
	Type extends string | undefined = string | undefined,
> = Node<Data & { shape: "circle" }, Type> & NodeLayout;

export type FreeFlowNode = RectangleNode | CircleNode;
