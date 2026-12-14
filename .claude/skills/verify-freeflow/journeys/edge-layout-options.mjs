import { storyUrl, waitForLayout } from "../scripts/lib.mjs";

const ENGINES = [
	["elk", "elk.layered.priority.direction on x→y", "y", "x"],
	["graphviz", "constraint=false on x→y", "x", "y"],
	["graphlay", "reverse_for_ranking on x→y", "x", "y"],
];

export default async ({ page, port, step, expect }) => {
	const top = async (id) => {
		await page.goto(storyUrl(port, id));
		const boxes = await waitForLayout(page, { timeout: 60000 });
		const [x, y] = ["x", "y"].map((name) => boxes.find((b) => b.id === name));
		return y.y + y.h <= x.y ? "y" : x.y + x.h <= y.y ? "x" : "neither";
	};

	for (const [engine, option, before, after] of ENGINES) {
		await step(
			`layout-edge-options--${engine}: ${option} flips the cycle, ${after} on top`,
			async () => {
				const without = await top(`layout-edge-options--${engine}-without`);
				const withOptions = await top(`layout-edge-options--${engine}`);
				expect(
					without === before,
					`without the option ${without} is on top, expected ${before}`,
				);
				expect(
					withOptions === after,
					`with the option ${withOptions} is on top, expected ${after}`,
				);
				return `without: ${without} on top, with: ${withOptions} on top`;
			},
		);
	}
};
