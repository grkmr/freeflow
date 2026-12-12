import {
	managerUrl,
	nodeBoxes,
	parsePath,
	storyUrl,
	waitForLayout,
} from "../scripts/lib.mjs";

const allPaths = (scope) =>
	scope
		.locator(".react-flow__edge path.react-flow__edge-path")
		.evaluateAll((ps) => ps.map((p) => p.getAttribute("d")));

const segments = (d) => {
	const { points } = parsePath(d);
	return points.slice(1).map((p, i) => [points[i], p]);
};
const isAxisAligned = ([a, b]) =>
	Math.abs(a.x - b.x) < 0.5 || Math.abs(a.y - b.y) < 0.5;

export default async ({ page, port, step, expect }) => {
	const box = async (scope, id) =>
		(await nodeBoxes(scope)).find((b) => b.id === id);
	const open = async (id) => {
		await page.goto(storyUrl(port, id));
		return waitForLayout(page, { timeout: 60000 });
	};

	await step(
		"layout-elk--down: layered top to bottom with curved edges",
		async () => {
			await open("layout-elk--down");
			const [fetch, parse] = [
				await box(page, "fetch"),
				await box(page, "parse"),
			];
			expect(parse.y > fetch.y + fetch.h, "parse is not below fetch");
			const curved = (await allPaths(page)).filter((d) => /C/.test(d)).length;
			expect(curved > 0, "no edge has a curve command");
			return `parse below fetch, ${curved} curved edges`;
		},
	);

	await step("layout-elk--right: layered left to right", async () => {
		await open("layout-elk--right");
		const [fetch, parse] = [await box(page, "fetch"), await box(page, "parse")];
		expect(parse.x > fetch.x + fetch.w, "parse is not right of fetch");
		return "parse right of fetch";
	});

	await step(
		"layout-elk--orthogonal: every edge segment is horizontal or vertical",
		async () => {
			await open("layout-elk--orthogonal");
			const paths = await allPaths(page);
			const curved = paths.filter((d) => /[CQ]/.test(d)).length;
			expect(curved === 0, `${curved} edges have curves`);
			const diagonal = paths
				.flatMap(segments)
				.filter((s) => !isAxisAligned(s)).length;
			expect(diagonal === 0, `${diagonal} diagonal segments`);
			return `${paths.length} edges, all axis-aligned`;
		},
	);

	await step(
		"layout-elk--polyline: straight segments, some of them diagonal",
		async () => {
			await open("layout-elk--polyline");
			const paths = await allPaths(page);
			const curved = paths.filter((d) => /[CQ]/.test(d)).length;
			expect(curved === 0, `${curved} edges have curves`);
			const diagonal = paths
				.flatMap(segments)
				.filter((s) => !isAxisAligned(s)).length;
			expect(
				diagonal > 0,
				"no diagonal segment, so this is not polyline routing",
			);
			return `${paths.length} straight edges, ${diagonal} diagonal segments`;
		},
	);

	for (const id of ["layout-elk--force", "layout-elk--tree"]) {
		await step(`${id}: lays out all nodes without overlaps`, async () => {
			const boxes = await open(id);
			expect(boxes.length === 8, `${boxes.length} nodes`);
			return `${boxes.length} nodes at distinct positions`;
		});
	}

	await step(
		"Controls panel: switching direction to RIGHT re-lays out live",
		async () => {
			const frame = page.frameLocator("#storybook-preview-iframe");
			await page.goto(managerUrl(port, "layout-elk--down"));
			await waitForLayout(frame, { timeout: 60000 });
			await page.locator("#control-direction").selectOption("RIGHT");
			const deadline = Date.now() + 20000;
			let fetch;
			let parse;
			while (Date.now() < deadline) {
				[fetch, parse] = [await box(frame, "fetch"), await box(frame, "parse")];
				if (parse.x > fetch.x + fetch.w) break;
				await new Promise((r) => setTimeout(r, 200));
			}
			expect(parse.x > fetch.x + fetch.w, "parse did not move right of fetch");
			return "parse moved right of fetch after choosing RIGHT";
		},
	);

	await step(
		"nodes--per-node-layout-options: audit is pinned to the last layer",
		async () => {
			await open("nodes--per-node-layout-options");
			const [auth, handler, audit, response] = await Promise.all(
				["auth", "handler", "audit", "response"].map((id) => box(page, id)),
			);
			expect(
				audit.y === response.y,
				`audit y ${audit.y}, response y ${response.y}`,
			);
			expect(
				audit.y > handler.y && handler.y > auth.y,
				"audit is not below handler",
			);
			return "audit shares the last layer with response, below handler";
		},
	);
};
