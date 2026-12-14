import { storyUrl, waitForLayout } from "../scripts/lib.mjs";

const layers = async (page, port, id) => {
	await page.goto(storyUrl(port, id));
	const boxes = await waitForLayout(page, { timeout: 60000 });
	const centers = Object.fromEntries(boxes.map((b) => [b.id, b.y + b.h / 2]));
	const ys = [...new Set(Object.values(centers).map(Math.round))].sort(
		(x, y) => x - y,
	);
	return Object.fromEntries(
		Object.entries(centers).map(([node, y]) => [
			node,
			ys.findIndex((l) => Math.abs(l - y) < 2),
		]),
	);
};

const show = (l) =>
	["a", "b", "c", "d", "e"].map((n) => `${n}${l[n]}`).join(" ");

export default async ({ page, port, step, expect }) => {
	for (const engine of ["elk", "graphviz", "graphlay"]) {
		await step(
			`layout-rank--${engine}-ends: first-layer option puts c in a's layer, last-layer option puts e in d's layer`,
			async () => {
				const without = await layers(
					page,
					port,
					`layout-rank--${engine}-without`,
				);
				const ends = await layers(page, port, `layout-rank--${engine}-ends`);
				expect(
					without.c !== without.a && without.e !== without.d,
					`without ranks: ${show(without)}`,
				);
				expect(ends.c === ends.a, `c is not in a's layer: ${show(ends)}`);
				expect(ends.e === ends.d, `e is not in d's layer: ${show(ends)}`);
				return `without: ${show(without)}, with: ${show(ends)}`;
			},
		);
	}
	await step(
		"layout-rank--graphviz-same: rank same:1 puts d and e in one rank",
		async () => {
			const l = await layers(page, port, "layout-rank--graphviz-same");
			expect(l.e === l.d, `e is not in d's rank: ${show(l)}`);
			return show(l);
		},
	);
};
