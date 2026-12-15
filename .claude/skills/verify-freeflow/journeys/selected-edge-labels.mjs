import { storyUrl, waitForLayout } from "../scripts/lib.mjs";

const coveredLabels = (page) =>
	page.evaluate(() =>
		[...document.querySelectorAll(".react-flow__edgelabel-renderer > *")]
			.filter((label) => {
				const r = label.getBoundingClientRect();
				return !label.contains(
					document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
				);
			})
			.map((label) => label.textContent?.trim()),
	);

export default async ({ page, port, step, expect }) => {
	for (const id of ["edges--labels", "edges--clickable"]) {
		await step(
			`${id}: clicking an edge's line keeps its labels on top`,
			async () => {
				await page.goto(storyUrl(port, id));
				await waitForLayout(page, { timeout: 60000 });
				const line = page
					.locator(".react-flow__edge path.react-flow__edge-interaction")
					.first();
				const point = await line.evaluate((path) => {
					const at = path.getPointAtLength(path.getTotalLength() * 0.3);
					const m = path.getScreenCTM();
					return { x: at.x * m.a + m.e, y: at.y * m.d + m.f };
				});
				await page.mouse.click(point.x, point.y);
				const selected = await page
					.locator(".react-flow__edge.selected")
					.count();
				const covered = await coveredLabels(page);
				expect(selected === 1, `${selected} selected edges, expected 1`);
				expect(
					covered.length === 0,
					`covered after the click: ${covered.join(", ")}`,
				);
				return "1 edge selected, no label covered";
			},
		);
	}
};
