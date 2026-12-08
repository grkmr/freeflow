import {
	nodeBoxes,
	overlaps,
	storyUrl,
	waitForLayout,
} from "../scripts/lib.mjs";

const STORIES = {
	"freeflow--pipeline": { nodes: 9, edges: 13, round: 3 },
	"freeflow--shop": { nodes: 28, edges: 47 },
	"freeflow--generated-large": { nodes: 80, edges: 108 },
	"freeflow--generated-huge": { nodes: 180, edges: 237 },
};

export default async ({ page, port, step, expect }) => {
	for (const [id, want] of Object.entries(STORIES)) {
		await step(`open ${id} and wait for the ELK layout to settle`, async () => {
			await page.goto(storyUrl(port, id));
			const boxes = await waitForLayout(page, { timeout: 60000 });
			expect(
				boxes.length === want.nodes,
				`${boxes.length} nodes, want ${want.nodes}`,
			);
			return `${boxes.length} nodes at distinct positions`;
		});

		await step(`${id}: no two nodes overlap`, async () => {
			const boxes = await nodeBoxes(page);
			const hits = [];
			for (let i = 0; i < boxes.length; i++)
				for (let j = i + 1; j < boxes.length; j++)
					if (overlaps(boxes[i], boxes[j]))
						hits.push(`${boxes[i].id}/${boxes[j].id}`);
			expect(hits.length === 0, `overlapping: ${hits.slice(0, 5).join(", ")}`);
			return "0 overlapping node pairs";
		});

		await step(`${id}: every edge is drawn`, async () => {
			const lengths = await page
				.locator(".react-flow__edge path.react-flow__edge-path")
				.evaluateAll((ps) => ps.map((p) => p.getTotalLength()));
			expect(
				lengths.length === want.edges,
				`${lengths.length} edges, want ${want.edges}`,
			);
			const empty = lengths.filter((l) => !(l > 1)).length;
			expect(empty === 0, `${empty} edges with an empty path`);
			return `${lengths.length} edges, all with visible paths`;
		});
	}

	await step(
		"pipeline: round and rectangle node shapes both render",
		async () => {
			await page.goto(storyUrl(port, "freeflow--pipeline"));
			await waitForLayout(page);
			const round = await page.locator(".react-flow__node .node-round").count();
			const rect = await page
				.locator(".react-flow__node .node-rectangle")
				.count();
			expect(
				round === 3 && rect === 6,
				`${round} round, ${rect} rectangle; want 3 and 6`,
			);
			return `${round} round (fetch, log, notify), ${rect} rectangle`;
		},
	);

	await step(
		"pipeline: the custom openArrow marker ends fetch to log",
		async () => {
			await page.goto(storyUrl(port, "freeflow--pipeline"));
			await waitForLayout(page);
			const id = "freeflow-custom-marker-openArrow";
			const end = await page
				.getByRole("group", { name: "Edge from fetch to log" })
				.locator("path.react-flow__edge-path")
				.getAttribute("marker-end");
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
		"shop: the three checkout self loops render as separate loops",
		async () => {
			await page.goto(storyUrl(port, "freeflow--shop"));
			await waitForLayout(page);
			const loops = page.getByRole("group", {
				name: "Edge from checkout to checkout",
			});
			const paths = await loops
				.locator("path.react-flow__edge-path")
				.evaluateAll((ps) => ps.map((p) => p.getAttribute("d")));
			expect(paths.length === 3, `${paths.length} self loops, want 3`);
			expect(new Set(paths).size === 3, "self loops share a path");
			return "3 self loops with distinct paths";
		},
	);
};
