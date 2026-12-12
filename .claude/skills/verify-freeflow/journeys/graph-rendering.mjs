import { overlaps, storyUrl, waitForLayout } from "../scripts/lib.mjs";

const STORIES = {
	"layout--down": { nodes: 8, edges: 9 },
	"nodes--shapes": { nodes: 4, edges: 4 },
	"nodes--polygon-shapes": { nodes: 9, edges: 12 },
	"edges--labels": { nodes: 4, edges: 3 },
	"edges--markers": { nodes: 7, edges: 6 },
	"edges--styles": { nodes: 5, edges: 4 },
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
			.getByRole("group", { name: `Edge from ${from} to ${to}` })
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
		"edges--markers: built-in markers sit on their edges",
		async () => {
			await open("edges--markers");
			const want = [
				["circle", "marker-end", "freeflow-marker-circle"],
				["diamond", "marker-end", "freeflow-marker-diamond"],
				["bar", "marker-start", "freeflow-marker-bar"],
			];
			for (const [target, attr, id] of want) {
				const value = await edgePath("source", target).getAttribute(attr);
				expect(value === `url('#${id}')`, `${target}: ${attr} is ${value}`);
			}
			return "circle, diamond (end) and bar (start) reference their markers";
		},
	);

	await step(
		"edges--markers: the custom openArrow marker ends source to custom",
		async () => {
			const id = "freeflow-custom-marker-openArrow";
			const end = await edgePath("source", "custom").getAttribute("marker-end");
			expect(end === `url('#${id}')`, `marker-end is ${end}`);
			const defs = await page.locator(`marker#${id}`).count();
			expect(defs === 1, `${defs} <marker id="${id}"> definitions rendered`);
			const stroke = await page
				.locator(`marker#${id} path`)
				.evaluate((p) => getComputedStyle(p).stroke);
			expect(stroke === "rgb(177, 177, 183)", `marker stroke is ${stroke}`);
			return `marker-end ${end}, drawn in the edge stroke color`;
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
