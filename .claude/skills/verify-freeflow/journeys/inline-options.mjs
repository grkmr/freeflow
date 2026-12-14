import { storyUrl, waitForLayout } from "../scripts/lib.mjs";

const viewport = (page) =>
	page.locator(".react-flow__viewport").evaluate((el) => el.style.transform);

export default async ({ page, port, step, expect }) => {
	await step(
		"layout-elk--inline-options: inline options lay the graph out to the right",
		async () => {
			await page.goto(storyUrl(port, "layout-elk--inline-options"));
			const boxes = await waitForLayout(page, { timeout: 60000 });
			const [fetch, parse] = ["fetch", "parse"].map((id) =>
				boxes.find((b) => b.id === id),
			);
			expect(parse.x > fetch.x + fetch.w, "parse is not right of fetch");
			return "parse right of fetch";
		},
	);

	await step(
		"layout-elk--inline-options: pan, then re-render twice: the view stays where the user put it",
		async () => {
			await page.mouse.move(640, 700);
			await page.mouse.down();
			await page.mouse.move(520, 620, { steps: 8 });
			await page.mouse.up();
			const panned = await viewport(page);
			const button = page.getByRole("button", { name: /Re-render/ });
			await button.click();
			await button.click();
			await page.waitForTimeout(2000);
			const after = await viewport(page);
			expect(after === panned, `view moved from ${panned} to ${after}`);
			return `view stays at ${after}`;
		},
	);
};
