import { overlaps, storyUrl, waitForLayout } from "../scripts/lib.mjs";

const ROUND = ["fetch", "notify"];

const measure = (page, round) =>
	page.evaluate((round) => {
		const toScreen = (path, point) => {
			const m = path.getScreenCTM();
			return {
				x: m.a * point.x + m.c * point.y + m.e,
				y: m.b * point.x + m.d * point.y + m.f,
			};
		};
		const boxes = Object.fromEntries(
			[...document.querySelectorAll(".react-flow__node")].map((el) => {
				const r = el.getBoundingClientRect();
				return [el.dataset.id, { x: r.x, y: r.y, w: r.width, h: r.height }];
			}),
		);
		const outlineGap = (id, p) => {
			const b = boxes[id];
			if (round.includes(id)) {
				const rx = b.w / 2;
				const ry = b.h / 2;
				const dx = p.x - (b.x + rx);
				const dy = p.y - (b.y + ry);
				return Math.abs(Math.hypot(dx / rx, dy / ry) - 1) * Math.min(rx, ry);
			}
			const inside =
				p.x >= b.x - 0.5 &&
				p.x <= b.x + b.w + 0.5 &&
				p.y >= b.y - 0.5 &&
				p.y <= b.y + b.h + 0.5;
			const toEdge = Math.min(
				Math.abs(p.x - b.x),
				Math.abs(p.x - b.x - b.w),
				Math.abs(p.y - b.y),
				Math.abs(p.y - b.y - b.h),
			);
			const outside = Math.hypot(
				Math.max(b.x - p.x, 0, p.x - b.x - b.w),
				Math.max(b.y - p.y, 0, p.y - b.y - b.h),
			);
			return inside ? toEdge : outside;
		};

		const edges = [...document.querySelectorAll(".react-flow__edge")].map(
			(el) => {
				const [, source, target] =
					el.getAttribute("aria-label")?.match(/^Edge from (.+) to (.+)$/) ??
					[];
				const path = el.querySelector("path.react-flow__edge-path");
				const length = path.getTotalLength();
				const samples = Array.from({ length: 201 }, (_, i) =>
					toScreen(path, path.getPointAtLength((length * i) / 200)),
				);
				return {
					source,
					target,
					d: path.getAttribute("d"),
					samples,
					startGap: outlineGap(source, samples[0]),
					endGap: outlineGap(target, samples.at(-1)),
				};
			},
		);

		const labels = [
			...document.querySelectorAll(
				".react-flow__edgelabel-renderer > div, .react-flow__edgelabel-renderer > button",
			),
		].map((el) => {
			const r = el.getBoundingClientRect();
			const c = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
			const off = Math.min(
				...edges.flatMap((e) =>
					e.samples.map((s) => Math.hypot(s.x - c.x, s.y - c.y)),
				),
			);
			return {
				text: el.textContent,
				off,
				box: { x: r.x, y: r.y, w: r.width, h: r.height },
			};
		});

		return { boxes, edges, labels };
	}, round);

const below = (b) => b.parse.y > b.fetch.y + b.fetch.h;
const right = (b) => b.parse.x > b.fetch.x + b.fetch.w;
const anywhere = () => true;

const STORIES = {
	"layout-graphviz--down": { direction: below, labelsApart: true },
	"layout-graphviz--right": { direction: right, labelsApart: true },
	"layout-graphviz--orthogonal": { direction: below, labelsApart: true },
	"layout-graphviz--polyline": { direction: below, labelsApart: true },
	"layout-graphviz--neato": { direction: anywhere, labelsApart: false },
	"layout-graphviz--circo": { direction: anywhere, labelsApart: false },
	"layout-elk--down": { direction: below, labelsApart: true },
	"edges--labels": { direction: anywhere, labelsApart: true },
};

export default async ({ page, port, step, expect }) => {
	for (const [id, { direction, labelsApart }] of Object.entries(STORIES)) {
		await step(
			`open ${id}: no overlaps, edges end on outlines, labels on edges`,
			async () => {
				await page.goto(storyUrl(port, id));
				const list = await waitForLayout(page, { timeout: 60000 });
				const hits = [];
				for (let i = 0; i < list.length; i++)
					for (let j = i + 1; j < list.length; j++)
						if (overlaps(list[i], list[j]))
							hits.push(`${list[i].id}/${list[j].id}`);
				expect(hits.length === 0, `overlapping: ${hits.join(", ")}`);

				const { boxes, edges, labels } = await measure(page, ROUND);
				expect(direction(boxes), "parse is not placed in the flow direction");

				const off = edges.filter((e) => e.startGap > 2 || e.endGap > 2);
				expect(
					off.length === 0,
					`ends off outline: ${off
						.map(
							(e) =>
								`${e.source}->${e.target} (${e.startGap.toFixed(1)}, ${e.endGap.toFixed(1)})`,
						)
						.join(", ")}`,
				);
				const loose = labels.filter((l) => l.off > 2);
				expect(
					loose.length === 0,
					`labels off their edge: ${loose
						.map((l) => `${l.text} ${l.off.toFixed(1)}px`)
						.join(", ")}`,
				);
				const crowded = [];
				for (let i = 0; i < labels.length; i++)
					for (let j = i + 1; j < labels.length; j++)
						if (overlaps(labels[i].box, labels[j].box))
							crowded.push(`${labels[i].text}/${labels[j].text}`);
				expect(
					!labelsApart || crowded.length === 0,
					`overlapping labels: ${crowded.join(", ")}`,
				);
				if (id === "layout-graphviz--orthogonal") {
					const diagonal = edges.filter(
						(e) => !/^M [\d. -]+( C( [\d. -]+){6})+$/.test(e.d),
					);
					expect(diagonal.length === 0, "unexpected path commands");
				}
				const worst = Math.max(...edges.flatMap((e) => [e.startGap, e.endGap]));
				return `${list.length} nodes, ${edges.length} edges, ${labels.length} labels; worst end gap ${worst.toFixed(2)}px, worst label offset ${Math.max(0, ...labels.map((l) => l.off)).toFixed(2)}px, ${crowded.length} overlapping label pairs`;
			},
		);
	}

	await step(
		"Controls panel: switching layout-graphviz--down to LR re-lays out live",
		async () => {
			await page.goto(
				`http://127.0.0.1:${port}/?path=/story/layout-graphviz--down`,
			);
			const frame = page.frameLocator("#storybook-preview-iframe");
			await waitForLayout(frame, { timeout: 60000 });
			await page.locator("#control-rankdir").selectOption("LR");
			const box = async (id) =>
				frame.locator(`.react-flow__node[data-id="${id}"]`).boundingBox();
			const deadline = Date.now() + 20000;
			let fetch;
			let parse;
			while (Date.now() < deadline) {
				[fetch, parse] = [await box("fetch"), await box("parse")];
				if (parse.x > fetch.x + fetch.width) break;
				await new Promise((r) => setTimeout(r, 200));
			}
			expect(
				parse.x > fetch.x + fetch.width,
				"parse did not move right of fetch",
			);
			return "parse moved right of fetch after choosing LR";
		},
	);
};
