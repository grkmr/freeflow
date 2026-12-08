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
		"edges--clickable: after selecting an edge, every label stays on top of the lines",
		async () => {
			await page.goto(storyUrl(port, "edges--clickable"));
			await waitForLayout(page, { timeout: 60000 });
			const pt = await page
				.getByRole("group", { name: "Edge from checkout to payment" })
				.locator("path.react-flow__edge-interaction")
				.evaluate((p) => {
					const at = p.getPointAtLength(p.getTotalLength() * 0.2);
					const m = p.getScreenCTM();
					return {
						x: at.x * m.a + at.y * m.c + m.e,
						y: at.x * m.b + at.y * m.d + m.f,
					};
				});
			await page.mouse.click(pt.x, pt.y);
			await page.keyboard.press("Escape");
			const selected = await page.locator(".react-flow__edge.selected").count();
			expect(selected === 1, `${selected} selected edges after the click`);
			const covered = await labels.locator(":scope > *").evaluateAll((els) =>
				els
					.filter((el) => {
						const r = el.getBoundingClientRect();
						const top = document.elementFromPoint(
							r.x + r.width / 2,
							r.y + r.height / 2,
						);
						return !el.contains(top);
					})
					.map((el) => el.textContent.trim() || "(icon)"),
			);
			expect(
				covered.length === 0,
				`covered by an edge line: ${covered.join(", ")}`,
			);
			return "checkout to payment selected; all labels still on top";
		},
	);
};
