import { storyUrl, waitForLayout } from "../scripts/lib.mjs";

const recordFrames = () => {
	window.__frames = [];
	const tick = () => {
		const nodes = [...document.querySelectorAll(".react-flow__node")];
		window.__frames.push({
			overlay: Boolean(
				document.querySelector('output[aria-label="Layout loading"]'),
			),
			nodes: nodes.length,
			positions: new Set(nodes.map((node) => node.style.transform)).size,
		});
		requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
};

const calls = (page) => page.getByLabel("onLayoutLoading calls").innerText();

const settle = async (page, expected) => {
	const deadline = Date.now() + 60000;
	while (Date.now() < deadline) {
		if ((await calls(page)) === expected) return;
		await page.waitForTimeout(200);
	}
	throw new Error(`calls are "${await calls(page)}", expected "${expected}"`);
};

export default async ({ page, port, step, expect }) => {
	await page.addInitScript(recordFrames);

	await step(
		"layout-loading--overlay: loading is true until the first layout lands, then false",
		async () => {
			await page.goto(storyUrl(port, "layout-loading--overlay"));
			await waitForLayout(page, { timeout: 60000 });
			await settle(page, "true false");
			const frames = await page.evaluate(() => window.__frames);
			const piled = frames.filter((f) => f.nodes > 1 && f.positions < f.nodes);
			const uncovered = piled.filter((f) => !f.overlay).length;
			expect(
				frames.some((f) => f.overlay),
				"the overlay never showed",
			);
			expect(
				uncovered === 0,
				`${uncovered} of ${piled.length} piled frames have no overlay`,
			);
			expect(!frames.at(-1).overlay, "the overlay is still showing");
			return `calls "true false", overlay over all ${piled.length} piled frames, gone at the end`;
		},
	);

	await step(
		"layout-loading--overlay: Add node: loading goes true, then false once the new node is placed",
		async () => {
			await page.evaluate(() => {
				window.__frames = [];
			});
			await page.getByRole("button", { name: "Add node" }).click();
			await settle(page, "true false true false");
			const boxes = await waitForLayout(page, { timeout: 60000 });
			const frames = await page.evaluate(() => window.__frames);
			expect(boxes.length === 5, `${boxes.length} nodes, expected 5`);
			expect(
				frames.some((f) => f.overlay),
				"the overlay never showed for the relayout",
			);
			expect(!frames.at(-1).overlay, "the overlay is still showing");
			return `calls "true false true false", 5 nodes apart`;
		},
	);

	await step(
		"layout-loading--empty: an empty graph reports not loading",
		async () => {
			await page.goto(storyUrl(port, "layout-loading--empty"));
			await settle(page, "false");
			await page.waitForTimeout(1500);
			const after = await calls(page);
			const overlay = await page
				.locator('output[aria-label="Layout loading"]')
				.count();
			expect(after === "false", `calls are "${after}"`);
			expect(overlay === 0, "the overlay is showing");
			return `calls "false", no overlay`;
		},
	);
};
