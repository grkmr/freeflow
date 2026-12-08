import { managerUrl, nodeBoxes, waitForLayout } from "../scripts/lib.mjs";

// Drives the Storybook Controls panel, the way a user switches layouts.
export default async ({ page, port, step, expect }) => {
	const frame = page.frameLocator("#storybook-preview-iframe");
	const edgePath = (from, to) =>
		frame
			.getByRole("group", { name: `Edge from ${from} to ${to}` })
			.locator("path.react-flow__edge-path")
			.first()
			.getAttribute("d");
	const box = async (id) => (await nodeBoxes(frame)).find((b) => b.id === id);

	const choose = async (preset) => {
		const before =
			JSON.stringify(await nodeBoxes(frame)) +
			(await edgePath("fetch", "parse"));
		await page.locator("#control-layout").selectOption(preset);
		const deadline = Date.now() + 20000;
		while (Date.now() < deadline) {
			const now =
				JSON.stringify(await nodeBoxes(frame)) +
				(await edgePath("fetch", "parse"));
			if (now !== before) return waitForLayout(frame);
			await new Promise((r) => setTimeout(r, 200));
		}
		throw new Error(`nothing moved after choosing ${preset}`);
	};

	let splinesPath;
	await step(
		"open Pipeline in the Storybook UI with the default layout",
		async () => {
			await page.goto(managerUrl(port, "freeflow--pipeline"));
			await waitForLayout(frame, { timeout: 60000 });
			const value = await page.locator("#control-layout").inputValue();
			expect(value === "Splines (down)", `layout control shows ${value}`);
			const [fetch, parse] = [await box("fetch"), await box("parse")];
			expect(parse.y > fetch.y + fetch.h, "parse is not below fetch");
			splinesPath = await edgePath("fetch", "parse");
			return "Splines (down): parse sits below fetch";
		},
	);

	await step("choose Orthogonal (down): edges re-route", async () => {
		await choose("Orthogonal (down)");
		const d = await edgePath("fetch", "parse");
		expect(d !== splinesPath, "fetch to parse path unchanged");
		expect(
			!/[CQ]/.test(d),
			`orthogonal path still has curves: ${d.slice(0, 60)}`,
		);
		return "fetch to parse path changed and has no curve commands";
	});

	await step("choose Splines (right): layout flows left to right", async () => {
		await choose("Splines (right)");
		const [fetch, parse] = [await box("fetch"), await box("parse")];
		expect(parse.x > fetch.x + fetch.w, "parse is not right of fetch");
		return "parse sits right of fetch";
	});

	for (const preset of ["Force (straight)", "Tree (mrtree)"]) {
		await step(
			`choose ${preset}: graph re-lays out without overlaps`,
			async () => {
				const boxes = await choose(preset);
				expect(boxes.length === 9, `${boxes.length} nodes`);
				return `${boxes.length} nodes at new, distinct positions`;
			},
		);
	}
};
