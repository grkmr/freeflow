import {
	boxOf,
	nodeBoxes,
	overlaps,
	storyUrl,
	waitForLayout,
} from "../scripts/lib.mjs";

const CENTER = {
	"edges--labels": ["places", "contains"],
	"edges--clickable": ["pay", "submit", "book"],
};
const END = {
	"edges--labels": ["1", "*", "0..1"],
	"edges--clickable": ["on risk"],
};

export default async ({ page, port, step, expect }) => {
	const labels = page.locator(".react-flow__edgelabel-renderer");

	for (const story of Object.keys(CENTER)) {
		await step(`open ${story}: every center label renders once`, async () => {
			await page.goto(storyUrl(port, story));
			await waitForLayout(page, { timeout: 60000 });
			for (const text of CENTER[story]) {
				const n = await labels.getByText(text, { exact: true }).count();
				expect(n === 1, `'${text}' found ${n} times`);
			}
			return CENTER[story].join(", ");
		});

		await step(`${story}: start and end labels render`, async () => {
			for (const text of END[story]) {
				const n = await labels.getByText(text, { exact: true }).count();
				expect(n > 0, `'${text}' not found`);
			}
			return END[story].join(", ");
		});

		await step(`${story}: no label covers a node`, async () => {
			const nodes = await nodeBoxes(page);
			const all = labels.locator(":scope > *");
			const n = await all.count();
			const hits = [];
			for (let i = 0; i < n; i++) {
				const label = await boxOf(all.nth(i));
				const text = (await all.nth(i).textContent()).trim() || "(icon)";
				for (const node of nodes)
					if (overlaps(label, node)) hits.push(`${text} on ${node.id}`);
			}
			expect(hits.length === 0, hits.join(", "));
			return `${n} labels, all clear of ${nodes.length} nodes`;
		});

		await step(
			`${story}: every clickable edge label has an accessible name`,
			async () => {
				const names = await labels
					.getByRole("button")
					.evaluateAll((bs) =>
						bs.map((b) =>
							(b.getAttribute("aria-label") ?? b.textContent ?? "").trim(),
						),
					);
				const unnamed = names.filter((n) => n === "").length;
				expect(
					unnamed === 0,
					`${unnamed} of ${names.length} label buttons have no accessible name`,
				);
				return `${names.length} buttons, all named`;
			},
		);
	}

	await step(
		"edges--styles: a text label on a colored edge is filled with the edge color",
		async () => {
			await page.goto(storyUrl(port, "edges--styles"));
			await waitForLayout(page, { timeout: 60000 });
			const colorsOf = (text) =>
				labels
					.locator("div, button")
					.filter({ has: page.getByText(text, { exact: true }) })
					.last()
					.evaluate((el) => {
						const style = getComputedStyle(el);
						return { background: style.backgroundColor, color: style.color };
					});
			const colored = await colorsOf("colored");
			const dashed = await colorsOf("dashed");
			const rich = await colorsOf("rich");
			expect(
				colored.background === "rgb(225, 29, 72)",
				`'colored' background is ${colored.background}`,
			);
			expect(
				colored.color === "rgb(255, 255, 255)",
				`'colored' text is ${colored.color}`,
			);
			expect(
				dashed.background === "rgb(255, 255, 255)",
				`'dashed' (no stroke color) background is ${dashed.background}`,
			);
			expect(
				rich.background === "rgb(255, 255, 255)",
				`'rich' (not text) background is ${rich.background}`,
			);
			return `colored: ${colored.background} with ${colored.color} text; dashed and rich stay ${dashed.background}`;
		},
	);
};
