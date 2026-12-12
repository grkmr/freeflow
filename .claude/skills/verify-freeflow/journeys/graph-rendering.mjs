import { overlaps, storyUrl, waitForLayout } from "../scripts/lib.mjs";

const STORIES = {
	"layout-elk--down": { nodes: 8, edges: 9 },
	"nodes--shapes": { nodes: 4, edges: 4 },
	"nodes--polygon-shapes": { nodes: 9, edges: 12 },
	"edges--labels": { nodes: 4, edges: 3 },
	"edges--markers": { nodes: 9, edges: 8 },
	"edges--styles": { nodes: 6, edges: 5 },
	"edges--self-loops": { nodes: 2, edges: 5 },
	"edges--clickable": { nodes: 6, edges: 5 },
	"scale--large-graph": { nodes: 180, edges: 237 },
};

export default async ({ page, port, step, expect }) => {
	const open = async (id) => {
		await page.goto(storyUrl(port, id));
		return waitForLayout(page, { timeout: 60000 });
	};
	const edgePath = (from, to) =>
		page
			.getByRole("group", { name: `Edge from ${from} to ${to}`, exact: true })
			.locator("path.react-flow__edge-path");

	for (const [id, want] of Object.entries(STORIES)) {
		await step(
			`open ${id}: laid out, no overlaps, every edge drawn`,
			async () => {
				const boxes = await open(id);
				expect(
					boxes.length === want.nodes,
					`${boxes.length} nodes, want ${want.nodes}`,
				);
				const hits = [];
				for (let i = 0; i < boxes.length; i++)
					for (let j = i + 1; j < boxes.length; j++)
						if (overlaps(boxes[i], boxes[j]))
							hits.push(`${boxes[i].id}/${boxes[j].id}`);
				expect(
					hits.length === 0,
					`overlapping: ${hits.slice(0, 5).join(", ")}`,
				);
				const lengths = await page
					.locator(".react-flow__edge path.react-flow__edge-path")
					.evaluateAll((ps) => ps.map((p) => p.getTotalLength()));
				expect(
					lengths.length === want.edges,
					`${lengths.length} edges, want ${want.edges}`,
				);
				const empty = lengths.filter((l) => !(l > 1)).length;
				expect(empty === 0, `${empty} edges with an empty path`);
				return `${boxes.length} nodes, ${lengths.length} edges, 0 overlaps`;
			},
		);
	}

	await step(
		"edges--clickable: fitView keeps every node inside the viewport",
		async () => {
			const boxes = await open("edges--clickable");
			const { width, height } = page.viewportSize();
			const outside = boxes.filter(
				(b) => b.x < 0 || b.y < 0 || b.x + b.w > width || b.y + b.h > height,
			);
			expect(
				outside.length === 0,
				`outside: ${outside.map((b) => b.id).join(", ")}`,
			);
			const span =
				Math.max(...boxes.map((b) => b.x + b.w)) -
				Math.min(...boxes.map((b) => b.x));
			expect(
				span > width / 2,
				`graph spans only ${span}px, so it was not fitted`,
			);
			return `all ${boxes.length} nodes visible, graph spans ${span}px`;
		},
	);

	await step(
		"nodes--shapes: round and rectangle nodes render their shapes",
		async () => {
			await open("nodes--shapes");
			const round = await page.locator(".react-flow__node .node-round").count();
			const rect = await page
				.locator(".react-flow__node .node-rectangle")
				.count();
			expect(
				round === 2 && rect === 2,
				`${round} round, ${rect} rectangle; want 2 and 2`,
			);
			return "2 round (client, cache), 2 rectangle (api, db)";
		},
	);

	await step(
		"edges--self-loops: three loops on queue are drawn apart",
		async () => {
			await open("edges--self-loops");
			const paths = await edgePath("queue", "queue").evaluateAll((ps) =>
				ps.map((p) => p.getAttribute("d")),
			);
			expect(paths.length === 3, `${paths.length} loops on queue, want 3`);
			expect(new Set(paths).size === 3, "loops on queue share a path");
			return "3 distinct loops on queue";
		},
	);

	await step(
		"edges--markers: every marker is drawn in its edge's color",
		async () => {
			await open("edges--markers");
			const markerOf = async (target, attr) => {
				const ref = await edgePath("source", target).getAttribute(attr);
				const id = ref?.match(/^url\('#(.+)'\)$/)?.[1];
				expect(id, `source to ${target} has no ${attr} (${ref})`);
				const marker = page.locator(`marker[id="${id}"]`);
				const count = await marker.count();
				expect(count === 1, `${count} <marker> elements for ${target} ${attr}`);
				return {
					id,
					color: await marker.evaluate((m) => getComputedStyle(m).color),
					shape: await marker.evaluate((m) => m.innerHTML),
				};
			};
			const grey = "rgb(177, 177, 183)";
			const red = "rgb(225, 29, 72)";
			const want = [
				["arrow", "marker-end", grey],
				["arrowClosed", "marker-end", grey],
				["circle", "marker-end", grey],
				["diamond", "marker-end", grey],
				["bar", "marker-start", grey],
				["custom", "marker-end", grey],
				["red", "marker-start", red],
				["red", "marker-end", red],
				["blue", "marker-end", "rgb(37, 99, 235)"],
			];
			const seen = [];
			for (const [target, attr, color] of want) {
				const marker = await markerOf(target, attr);
				expect(
					marker.color === color,
					`${target} ${attr} is ${marker.color}, want ${color}`,
				);
				seen.push({ target, attr, ...marker });
			}
			const ids = new Set(seen.map((m) => m.id));
			expect(ids.size === seen.length, "two edge ends share a marker id");
			const shapeOf = (target, attr) =>
				seen.find((m) => m.target === target && m.attr === attr).shape;
			expect(
				shapeOf("red", "marker-end") === shapeOf("custom", "marker-end"),
				"the red edge's custom marker differs from the grey one",
			);
			expect(
				shapeOf("circle", "marker-end") !== shapeOf("diamond", "marker-end"),
				"circle and diamond draw the same shape",
			);
			return `${seen.length} marker ends, each with its own <marker>; grey ones ${grey}, both ends of the red edge ${red}, the blue marker on a red edge rgb(37, 99, 235)`;
		},
	);

	await step(
		"nodes--polygon-shapes: edges end on the diamond, triangle and hexagon outlines",
		async () => {
			await open("nodes--polygon-shapes");
			const result = await page.evaluate(() => {
				const OUTLINES = {
					diamond: [
						[0.5, 0],
						[1, 0.5],
						[0.5, 1],
						[0, 0.5],
					],
					triangle: [
						[0.5, 0],
						[1, 1],
						[0, 1],
					],
					hexagon: [
						[0.25, 0],
						[0.75, 0],
						[1, 0.5],
						[0.75, 1],
						[0.25, 1],
						[0, 0.5],
					],
				};
				const boxes = Object.fromEntries(
					[...document.querySelectorAll(".react-flow__node")].map((el) => {
						const [, x, y] = el.style.transform.match(
							/translate\(([-\d.]+)px, ?([-\d.]+)px\)/,
						);
						return [
							el.dataset.id,
							{ x: +x, y: +y, w: el.offsetWidth, h: el.offsetHeight },
						];
					}),
				);
				const toSegment = (p, a, b) => {
					const dx = b[0] - a[0];
					const dy = b[1] - a[1];
					const t = Math.max(
						0,
						Math.min(
							1,
							((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy),
						),
					);
					return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
				};
				const toOutline = (p, corners) =>
					Math.min(
						...corners.map((a, i) =>
							toSegment(p, a, corners[(i + 1) % corners.length]),
						),
					);
				const ends = [];
				for (const edge of document.querySelectorAll(".react-flow__edge")) {
					const [source, target] = edge.dataset.id.split("-");
					const nums = edge
						.querySelector("path.react-flow__edge-path")
						.getAttribute("d")
						.match(/-?\d*\.?\d+(?:e-?\d+)?/g)
						.map(Number);
					for (const [node, point] of [
						[source, nums.slice(0, 2)],
						[target, nums.slice(-2)],
					]) {
						const shape = OUTLINES[node];
						if (!shape) continue;
						const b = boxes[node];
						const corners = shape.map(([fx, fy]) => [
							b.x + fx * b.w,
							b.y + fy * b.h,
						]);
						const box = [
							[b.x, b.y],
							[b.x + b.w, b.y],
							[b.x + b.w, b.y + b.h],
							[b.x, b.y + b.h],
						];
						ends.push({
							edge: edge.dataset.id,
							node,
							outline: toOutline(point, corners),
							box: toOutline(point, box),
						});
					}
				}
				return ends;
			});
			const off = result.filter((end) => end.outline > 1);
			expect(
				off.length === 0,
				`${off.length} of ${result.length} ends miss the outline: ${JSON.stringify(off.slice(0, 3))}`,
			);
			const inside = result.filter((end) => end.box > 1).length;
			expect(
				inside > 0,
				"no end is inside the bounding box, so nothing was clipped",
			);
			const worst = Math.max(...result.map((end) => end.outline));
			return `${result.length} ends on the outline (worst ${worst.toFixed(2)}px), ${inside} of them inside the bounding box`;
		},
	);
};
