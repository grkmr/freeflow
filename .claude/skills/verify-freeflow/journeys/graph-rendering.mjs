import { overlaps, storyUrl, waitForLayout } from "../scripts/lib.mjs";

const STORIES = {
	"layout--down": { nodes: 8, edges: 9 },
	"nodes--shapes": { nodes: 4, edges: 4 },
	"edges--labels": { nodes: 4, edges: 3 },
	"edges--markers": { nodes: 7, edges: 6 },
	"edges--colored-markers": { nodes: 5, edges: 4 },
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
		"edges--colored-markers: each colored marker is drawn in its own color",
		async () => {
			await open("edges--colored-markers");
			const markerOf = async (target) => {
				const end = await edgePath("source", target).getAttribute("marker-end");
				const id = end?.match(/^url\('#(.+)'\)$/)?.[1];
				expect(id, `source to ${target} has no marker-end (${end})`);
				const color = await page
					.locator(`marker[id="${id}"] path`)
					.evaluate((p) => {
						const style = getComputedStyle(p);
						return style.fill === "none" ? style.stroke : style.fill;
					});
				return { id, color };
			};
			const red = await markerOf("diamond");
			const redAgain = await markerOf("again");
			const blue = await markerOf("custom");
			const plain = await markerOf("plain");
			expect(red.color === "rgb(225, 29, 72)", `red diamond is ${red.color}`);
			expect(blue.color === "rgb(37, 99, 235)", `blue custom is ${blue.color}`);
			expect(
				plain.color === "rgb(177, 177, 183)",
				`uncolored diamond is ${plain.color}`,
			);
			expect(redAgain.id === red.id, "two red diamonds use different markers");
			expect(
				plain.id !== red.id,
				"colored and uncolored diamond share a marker",
			);
			const redDefs = await page.locator(`marker[id="${red.id}"]`).count();
			expect(redDefs === 1, `${redDefs} definitions of ${red.id}`);
			return `red diamond ${red.color}, blue custom ${blue.color}, uncolored ${plain.color}; both red edges share 1 marker`;
		},
	);
};
