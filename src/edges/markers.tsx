import type { EdgeMarkerType } from "@xyflow/react";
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

export type MarkerId =
	| `freeflow-marker-${string}`
	| `freeflow-custom-marker-${string}`;

export type ColoredMarker = { type: MarkerId; color: string };

export const isColoredMarker = (
	marker: EdgeMarkerType | ColoredMarker | undefined,
): marker is ColoredMarker =>
	typeof marker === "object" && marker.type.startsWith("freeflow-");

const encodeColor = (color: string) =>
	[...color]
		.map((char) =>
			/[a-zA-Z0-9]/.test(char)
				? char
				: `_${(char.codePointAt(0) ?? 0).toString(16)}`,
		)
		.join("");

export const coloredMarkerId = ({ type, color }: ColoredMarker) =>
	`${type}--${encodeColor(color)}`;

const MarkerElement = ({
	id,
	shape: { size, children },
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
		style={{ color }}
	>
		{children}
	</marker>
);

const shapesById = ({ ids, shapes }: Markers) =>
	Object.entries<MarkerShape>(shapes).map(
		([name, shape]) => [ids[name] as string, shape] as const,
	);

export const EdgeMarkerDefinitions = ({
	markers,
	coloredMarkers,
}: {
	markers?: Markers | undefined;
	coloredMarkers: ColoredMarker[];
}) => {
	const shapes = new Map([
		...shapesById(BUILT_IN_MARKERS),
		...(markers ? shapesById(markers) : []),
	]);

	return (
		<svg
			style={{ position: "absolute", width: 0, height: 0 }}
			aria-hidden="true"
		>
			<defs>
				{[...shapes].map(([id, shape]) => (
					<MarkerElement key={id} id={id} shape={shape} color={MARKER_COLOR} />
				))}
				{coloredMarkers.map((marker) => {
					const shape = shapes.get(marker.type);
					const id = coloredMarkerId(marker);
					return (
						shape && (
							<MarkerElement
								key={id}
								id={id}
								shape={shape}
								color={marker.color}
							/>
						)
					);
				})}
			</defs>
		</svg>
	);
};
