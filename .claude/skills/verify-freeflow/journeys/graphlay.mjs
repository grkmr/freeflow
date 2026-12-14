import {
	nodeBoxes,
	overlaps,
	parsePath,
	storyUrl,
	waitForLayout,
} from "../scripts/lib.mjs";

const screenPaths = (page) =>
	page.locator(".react-flow__edge").evaluateAll((groups) =>
		groups.map((group) => {
			const path = group.querySelector("path.react-flow__edge-path");
			const ctm = path.getScreenCTM();
			const length = path.getTotalLength();
			const samples = Array.from({ length: 101 }, (_, i) => {
				const p = path
					.getPointAtLength((length * i) / 100)
					.matrixTransform(ctm);
				return { x: p.x, y: p.y };
			});
			return {
				name: group.getAttribute("aria-label"),
				d: path.getAttribute("d"),
				samples,
			};
		}),
	);

const segments = (d) => {
	const { points } = parsePath(d);
	return points.slice(1).map((p, i) => [points[i], p]);
};
const isAxisAligned = ([a, b]) =>
	Math.abs(a.x - b.x) < 0.5 || Math.abs(a.y - b.y) < 0.5;
const center = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

export default async ({ page, port, step, expect }) => {
	const open = async (id) => {
		await page.goto(storyUrl(port, id));
		return waitForLayout(page, { timeout: 60000 });
	};
	const noOverlaps = (boxes) => {
		const hits = boxes.flatMap((a, i) =>
			boxes
				.slice(i + 1)
				.filter((b) => overlaps(a, b))
				.map((b) => `${a.id}/${b.id}`),
		);
		expect(hits.length === 0, `overlapping nodes: ${hits.join(", ")}`);
	};
	const byId = (boxes, id) => boxes.find((b) => b.id === id);

	await step(
		"layout-graphlay--down: layered top to bottom, axis-aligned edges",
		async () => {
			const boxes = await open("layout-graphlay--down");
			noOverlaps(boxes);
			const [fetch, parse] = [byId(boxes, "fetch"), byId(boxes, "parse")];
			expect(parse.y > fetch.y + fetch.h, "parse is not below fetch");
			const paths = await screenPaths(page);
			expect(paths.length === 10, `expected 10 edges, got ${paths.length}`);
			const diagonal = paths
				.flatMap(({ d }) => segments(d))
				.filter((s) => !isAxisAligned(s)).length;
			expect(diagonal === 0, `${diagonal} diagonal segments`);
			return `${boxes.length} nodes apart, parse below fetch, ${paths.length} axis-aligned edges`;
		},
	);

	await step(
		"layout-graphlay--down: the center label sits on its edge",
		async () => {
			const label = page
				.locator(".react-flow__edgelabel-renderer")
				.getByText("raw", { exact: true });
			const r = await label.boundingBox();
			const c = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
			const edge = (await screenPaths(page)).find(
				(p) => p.name === "Edge from fetch to parse",
			);
			const gap = Math.min(
				...edge.samples.map((p) => Math.hypot(p.x - c.x, p.y - c.y)),
			);
			expect(gap < 2, `label "raw" is ${gap.toFixed(1)}px off its edge`);
			return `label "raw" ${gap.toFixed(2)}px from its edge`;
		},
	);

	await step(
		"layout-graphlay--down: edges end on the diamond and circle outlines",
		async () => {
			const boxes = await nodeBoxes(page);
			const paths = await screenPaths(page);
			const end = (name) => paths.find((p) => p.name === name).samples.at(-1);
			const start = (name) => paths.find((p) => p.name === name).samples[0];
			const onDiamond = (p, b) => {
				const c = center(b);
				return (
					Math.abs(p.x - c.x) / (b.w / 2) + Math.abs(p.y - c.y) / (b.h / 2)
				);
			};
			const onEllipse = (p, b) => {
				const c = center(b);
				return Math.hypot((p.x - c.x) / (b.w / 2), (p.y - c.y) / (b.h / 2));
			};
			const diamond = onDiamond(
				end("Edge from parse to validate"),
				byId(boxes, "validate"),
			);
			const circle = onEllipse(
				start("Edge from fetch to cache"),
				byId(boxes, "fetch"),
			);
			expect(
				Math.abs(diamond - 1) < 0.08,
				`parse→validate ends at ${diamond.toFixed(3)} of the diamond`,
			);
			expect(
				Math.abs(circle - 1) < 0.08,
				`fetch→cache starts at ${circle.toFixed(3)} of the circle`,
			);
			return `diamond outline ${diamond.toFixed(3)}, circle outline ${circle.toFixed(3)} (1 = on the outline)`;
		},
	);

	await step("layout-graphlay--right: layered left to right", async () => {
		const boxes = await open("layout-graphlay--right");
		noOverlaps(boxes);
		const [fetch, parse] = [byId(boxes, "fetch"), byId(boxes, "parse")];
		expect(parse.x > fetch.x + fetch.w, "parse is not right of fetch");
		return "parse right of fetch";
	});

	await step(
		"layout-graphlay--diagonal: some edge segments are diagonal",
		async () => {
			const boxes = await open("layout-graphlay--diagonal");
			noOverlaps(boxes);
			const diagonal = (await screenPaths(page))
				.flatMap(({ d }) => segments(d))
				.filter((s) => !isAxisAligned(s)).length;
			expect(diagonal > 0, "no diagonal segment");
			return `${diagonal} diagonal segments`;
		},
	);

	await step(
		"layout-graphlay--process-map: lays out without overlaps",
		async () => {
			const boxes = await open("layout-graphlay--process-map");
			noOverlaps(boxes);
			return `${boxes.length} nodes apart`;
		},
	);

	await step(
		"layout-graphlay--per-node-options: rank last puts audit in the last layer",
		async () => {
			const boxes = await open("layout-graphlay--per-node-options");
			noOverlaps(boxes);
			const [audit, handler, response] = ["audit", "handler", "response"].map(
				(id) => byId(boxes, id),
			);
			expect(
				Math.abs(center(audit).y - center(response).y) < 1,
				"audit is not in response's layer",
			);
			expect(audit.y > handler.y + handler.h, "audit is not below handler");
			return "audit shares the last layer with response, below handler";
		},
	);
};
