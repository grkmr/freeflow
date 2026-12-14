import { storyUrl } from "../scripts/lib.mjs";

const CASES = [
	["layout-errors--elk", /no-such-algorithm/],
	["layout-errors--graphviz", /Layout was not done/],
	["layout-errors--graphlay", /too many nodes: 3, limit is 1/],
];

export default async ({ page, port, step, expect }) => {
	for (const [id, message] of CASES) {
		await step(`${id}: the invalid option reaches onLayoutError`, async () => {
			await page.goto(storyUrl(port, id));
			const alert = page.getByRole("alert");
			await alert.waitFor({ timeout: 60000 });
			const text = await alert.innerText();
			expect(message.test(text), `alert says "${text}"`);
			return `alert: ${text.slice(0, 120)}`;
		});
	}
};
