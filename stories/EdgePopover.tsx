import {
	type MouseEvent,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import type { StoryEdge } from "./flow";

export type OpenEdge = { edge: StoryEdge; x: number; y: number };

export const getAnchor = (event: MouseEvent<Element>) => {
	if (event.detail > 0) return { x: event.clientX, y: event.clientY };
	const rect = event.currentTarget.getBoundingClientRect();
	return { x: rect.right, y: rect.bottom };
};

const POPOVER_OFFSET = 10;

export const EdgePopover = ({
	open: { edge, x, y },
	onClose,
}: {
	open: OpenEdge;
	onClose: () => void;
}) => {
	const ref = useRef<HTMLDialogElement>(null);
	const [position, setPosition] = useState({ left: x, top: y });

	useLayoutEffect(() => {
		const { width, height } = ref.current?.getBoundingClientRect() ?? {
			width: 0,
			height: 0,
		};
		const fitsRight = x + POPOVER_OFFSET + width < window.innerWidth;
		const fitsBelow = y + POPOVER_OFFSET + height < window.innerHeight;
		setPosition({
			left: fitsRight ? x + POPOVER_OFFSET : x - POPOVER_OFFSET - width,
			top: fitsBelow ? y + POPOVER_OFFSET : y - POPOVER_OFFSET - height,
		});
		ref.current?.focus();
	}, [x, y]);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
		};
		const onPointerDown = (event: PointerEvent) => {
			if (!ref.current?.contains(event.target as Node)) onClose();
		};
		document.addEventListener("keydown", onKeyDown);
		document.addEventListener("pointerdown", onPointerDown);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("pointerdown", onPointerDown);
		};
	}, [onClose]);

	return (
		<dialog
			open
			ref={ref}
			className="edge-popover"
			aria-label={`${edge.source} to ${edge.target}`}
			tabIndex={-1}
			style={position}
		>
			<h2>
				{edge.source} → {edge.target}
			</h2>
			<p>{edge.description}</p>
		</dialog>
	);
};
