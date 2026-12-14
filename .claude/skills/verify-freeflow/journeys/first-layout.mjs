import { storyUrl, waitForLayout } from "../scripts/lib.mjs";

const STORIES = [
	"layout-elk--down",
	"layout-graphviz--down",
	"layout-graphlay--down",
];

const recordFrames = () => {
	window.__frames = [];
	const tick = () => {
		const viewport = document.querySelector(".react-flow__viewport");
		const nodes = [...document.querySelectorAll(".react-flow__node")];
		if (viewport && nodes.length > 0) {
			window.__frames.push({
				visible: getComputedStyle(viewport).visibility === "visible",
				nodes: nodes.length,
				positions: new Set(nodes.map((node) => node.style.transform)).size,
			});
		}
		requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
};

export default async ({ page, port, step, expect }) => {
	await page.addInitScript(recordFrames);
	for (const id of STORIES) {
		await step(
			`${id}: the nodes never show piled up before the first layout`,
			async () => {
				await page.goto(storyUrl(port, id));
				await waitForLayout(page, { timeout: 60000 });
				const frames = await page.evaluate(() => window.__frames);
				const piled = frames.filter((frame) => frame.positions < frame.nodes);
				const shownPiled = piled.filter((frame) => frame.visible);
				expect(frames.at(-1)?.visible, "the laid-out graph is not visible");
				expect(
					shownPiled.length === 0,
					`${shownPiled.length} of ${frames.length} frames show the nodes piled up`,
				);
				return `${piled.length} piled frames, all hidden; ${frames.length} frames recorded`;
			},
		);
	}
};
