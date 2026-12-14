import type { Node } from "@xyflow/react";
import type {
	DeepPartial,
	LayoutOptions as GraphlayOptions,
	Preset as GraphlayPreset,
} from "graphlay";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import type { MarkerShape } from "../edges/markers";

export type Position = {
	x: number;
	y: number;
};

export type EdgeType = {
	id: string;
	source: string;
	target: string;
	layoutOptions?: Record<string, string> | undefined;
	style?: CSSProperties;
	animated?: boolean;
	markerStart?: MarkerShape;
	markerEnd?: MarkerShape;
	label?: ReactNode;
	startLabel?: ReactNode;
	endLabel?: ReactNode;
	onClick?: ((edge: EdgeType, event: MouseEvent<Element>) => void) | undefined;
	clickIcon?: ReactNode;
};

export type NodeShape =
	| "rectangle"
	| "circle"
	| "diamond"
	| "triangle"
	| "hexagon";

type NodeData = Record<string, unknown>;

type NodeLayout = { layoutOptions?: Record<string, string> | undefined };

type ShapeData<Shape extends NodeShape> = "rectangle" extends Shape
	? { shape?: Shape | undefined }
	: { shape: Shape };

export type ShapeNode<
	Shape extends NodeShape = NodeShape,
	Data extends NodeData = NodeData,
	Type extends string | undefined = string | undefined,
> = Node<Data & ShapeData<Shape>, Type> & NodeLayout;

export type RectangleNode<
	Data extends NodeData = NodeData,
	Type extends string | undefined = string | undefined,
> = ShapeNode<"rectangle", Data, Type>;

export type CircleNode<
	Data extends NodeData = NodeData,
	Type extends string | undefined = string | undefined,
> = ShapeNode<"circle", Data, Type>;

export type FreeFlowNode = ShapeNode;

export type NodeInput<N extends FreeFlowNode = FreeFlowNode> =
	N extends FreeFlowNode
		? Omit<N, "position"> & { position?: Position | undefined }
		: never;

export type GraphlayLayoutOptions = DeepPartial<GraphlayOptions> & {
	preset?: GraphlayPreset | undefined;
};

export type LayoutSettings =
	| {
			layoutEngine?: "elk" | undefined;
			layoutOptions?: Record<string, string> | undefined;
	  }
	| {
			layoutEngine: "graphviz";
			layoutOptions?: Record<string, string> | undefined;
	  }
	| {
			layoutEngine: "graphlay";
			layoutOptions?: GraphlayLayoutOptions | undefined;
	  };
