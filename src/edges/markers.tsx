import type { ReactNode } from "react";

const MARKER_COLOR = "var(--xy-edge-stroke, #b1b1b7)";

export type MarkerShape = {
	size: number;
	children: ReactNode;
};

export type Markers<
	Name extends string = string,
	Prefix extends string = string,
> = {
	readonly ids: { readonly [N in Name]: `${Prefix}-${N}` };
	readonly shapes: Readonly<Record<Name, MarkerShape>>;
};

const createMarkers = <Name extends string, Prefix extends string>(
	prefix: Prefix,
	shapes: Record<Name, MarkerShape>,
): Markers<Name, Prefix> => ({
	ids: Object.fromEntries(
		Object.keys(shapes).map((name) => [name, `${prefix}-${name}`]),
	) as Markers<Name, Prefix>["ids"],
	shapes,
});

const BUILT_IN_MARKERS = createMarkers("freeflow-marker", {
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
});

export const EDGE_MARKERS = BUILT_IN_MARKERS.ids;

export const defineMarkers = <Name extends string>(
	shapes: Record<Name, MarkerShape>,
) => createMarkers("freeflow-custom-marker", shapes);

const markerElements = ({ ids, shapes }: Markers) =>
	Object.entries<MarkerShape>(shapes).map(([name, { size, children }]) => (
		<marker
			key={ids[name]}
			id={ids[name]}
			viewBox="0 0 10 10"
			refX={10}
			refY={5}
			markerWidth={size}
			markerHeight={size}
			orient="auto-start-reverse"
			markerUnits="userSpaceOnUse"
			style={{ color: MARKER_COLOR }}
		>
			{children}
		</marker>
	));

export const EdgeMarkerDefinitions = ({
	markers,
}: {
	markers?: Markers | undefined;
}) => (
	<svg style={{ position: "absolute", width: 0, height: 0 }} aria-hidden="true">
		<defs>
			{markerElements(BUILT_IN_MARKERS)}
			{markers && markerElements(markers)}
		</defs>
	</svg>
);
