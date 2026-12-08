import {
	boxOf,
	nodeBoxes,
	overlaps,
	storyUrl,
	waitForLayout,
} from "../scripts/lib.mjs";

// [story, label text, node it must not cover, edge it belongs to]
const END_LABELS = [
	["freeflow--pipeline", "1", "transform", "transform to store, start"],
	["freeflow--pipeline", "n", "store", "transform to store, end"],
	["freeflow--pipeline", "on error", "validate", "validate to log, start"],
	["freeflow--shop", "JWT", "auth", "gateway to auth, end"],
	["freeflow--shop", "1", "cart", "cart to checkout, start"],
	["freeflow--shop", "0..1", "checkout", "cart to checkout, end"],
	["freeflow--shop", "1", "users", "users to postgres, start"],
	["freeflow--shop", "*", "postgres", "users to postgres, end"],
];

const CENTER_LABELS = {
	"freeflow--pipeline": ["raw", "rows"],
	"freeflow--shop": ["submit", "pay", "publish"],
};

export default async ({ page, port, step, expect }) => {
	const labels = page.locator(".react-flow__edgelabel-renderer");

	for (const story of Object.keys(CENTER_LABELS)) {
		await step(`open ${story}: every center label renders once`, async () => {
			await page.goto(storyUrl(port, story));
			await waitForLayout(page, { timeout: 60000 });
			for (const text of CENTER_LABELS[story]) {
				const n = await labels.getByText(text, { exact: true }).count();
				expect(n === 1, `'${text}' found ${n} times`);
			}
			return CENTER_LABELS[story].join(", ");
		});

		for (const [, text, nodeId, edge] of END_LABELS.filter(
			([s]) => s === story,
		)) {
			await step(
				`${story}: '${text}' (${edge}) does not cover node ${nodeId}`,
				async () => {
					// Several edges can share a label text; none of them may cover the node.
					const matches = labels.getByText(text, { exact: true });
					const n = await matches.count();
					expect(n > 0, `'${text}' not found`);
					const node = (await nodeBoxes(page)).find((b) => b.id === nodeId);
					for (let i = 0; i < n; i++) {
						const label = await boxOf(matches.nth(i));
						expect(
							!overlaps(label, node),
							`label at ${JSON.stringify(label)} covers ${JSON.stringify(node)}`,
						);
					}
					return `${n} '${text}' label(s) clear of the node`;
				},
			);
		}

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
};
