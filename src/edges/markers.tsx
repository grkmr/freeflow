import type { ReactNode } from "react";

export type MarkerShape = {
	size: number;
	children: ReactNode;
	color?: string | undefined;
};

export const EDGE_MARKERS = {
	arrow: {
		size: 12,
		children: (
			<path
				d="M 1 1.5 L 9 5 L 1 8.5"
				fill="none"
				stroke="currentColor"
				strokeWidth={1.5}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		),
	},
	arrowClosed: {
		size: 12,
		children: <path d="M 0 1 L 10 5 L 0 9 Z" fill="currentColor" />,
	},
	circle: {
		size: 9,
		children: <circle cx={5} cy={5} r={5} fill="currentColor" />,
	},
	diamond: {
		size: 14,
		children: <path d="M 0 5 L 5 1 L 10 5 L 5 9 Z" fill="currentColor" />,
	},
	bar: {
		size: 12,
		children: <path d="M 9 0 L 9 10" stroke="currentColor" strokeWidth={2} />,
	},
} as const satisfies Record<string, MarkerShape>;

export const EdgeMarker = ({
	id,
	shape: { size, children, color: shapeColor },
	color,
}: {
	id: string;
	shape: MarkerShape;
	color: string;
}) => (
	<marker
		id={id}
		viewBox="0 0 10 10"
		refX={10}
		refY={5}
		markerWidth={size}
		markerHeight={size}
		orient="auto-start-reverse"
		markerUnits="userSpaceOnUse"
		style={{ color: shapeColor ?? color }}
	>
		{children}
	</marker>
);
