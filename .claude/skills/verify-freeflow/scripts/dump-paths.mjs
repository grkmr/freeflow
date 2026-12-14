import { writeFileSync } from "node:fs";
import { launchBrowser, parseArgs, storyUrl, waitForLayout } from "./lib.mjs";

const { port, rest } = parseArgs(process.argv.slice(2));
const outFile = rest[0];
if (!outFile) {
	console.error("usage: dump-paths.mjs <out.json> [--port N]");
	process.exit(2);
}

const index = await (await fetch(`http://127.0.0.1:${port}/index.json`)).json();
const ids = Object.values(index.entries)
	.filter(
		(entry) => entry.type === "story" && !entry.tags?.includes("layout-fails"),
	)
	.map((entry) => entry.id)
	.sort();

const { browser } = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const result = {};
for (const id of ids) {
	await page.goto(storyUrl(port, id));
	await waitForLayout(page, { timeout: 60000 });
	result[id] = await page
		.locator(".react-flow__edge")
		.evaluateAll((edges) =>
			Object.fromEntries(
				edges.map((edge) => [
					edge.getAttribute("data-id"),
					edge.querySelector("path.react-flow__edge-path")?.getAttribute("d"),
				]),
			),
		);
}
await browser.close();
writeFileSync(outFile, `${JSON.stringify(result, null, "\t")}\n`);
console.log(
	`${ids.length} stories, ${Object.values(result).reduce((n, edges) => n + Object.keys(edges).length, 0)} edges -> ${outFile}`,
);
