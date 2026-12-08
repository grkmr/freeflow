import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

export const REPO = execFileSync("git", ["rev-parse", "--show-toplevel"], {
	encoding: "utf8",
}).trim();
export const HOME = path.join(os.homedir(), ".cache", "verify-freeflow");
export const stateDir = (port) => path.join(HOME, "state", String(port));
export const ARTIFACTS = path.join(HOME, "artifacts");
export const artifactsDir = (runId) => path.join(ARTIFACTS, runId);

export const parseArgs = (argv) => {
	const flags = {};
	const rest = [];
	for (let i = 0; i < argv.length; i++) {
		if (argv[i].startsWith("--")) flags[argv[i].slice(2)] = argv[++i];
		else rest.push(argv[i]);
	}
	const port = Number(flags.port ?? process.env.VERIFY_FREEFLOW_PORT ?? 6116);
	return { flags, rest, port };
};

export const readInstance = (port) => {
	const file = path.join(stateDir(port), "instance.json");
	return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
};

const statFields = (pid) => {
	try {
		const stat = fs.readFileSync(`/proc/${pid}/stat`, "utf8");
		return stat.slice(stat.lastIndexOf(")") + 2).split(" ");
	} catch {
		return null;
	}
};

// launch spawns Storybook detached, which makes it a session leader. pnpm 12
// moves its children into their own process groups, but they all keep this
// session id, so the session is what "processes we started" means.
export const sessionOf = (pid) => Number(statFields(pid)?.[3]) || null;

export const sessionPids = (sid) =>
	fs
		.readdirSync("/proc")
		.filter((d) => /^\d+$/.test(d))
		.map(Number)
		.filter((pid) => sessionOf(pid) === sid);

// playwright is a transitive dependency of @vitest/browser-playwright.
const loadPlaywright = () => {
	const req = createRequire(path.join(REPO, "package.json"));
	const viaVitest = createRequire(req.resolve("@vitest/browser-playwright"));
	return viaVitest("playwright");
};

// The installed playwright may expect a browser revision the cache lacks.
// Fall back to the newest cached headless shell before giving up.
const resolveExecutable = (chromium) => {
	if (fs.existsSync(chromium.executablePath())) return undefined;
	const cache = path.join(os.homedir(), ".cache", "ms-playwright");
	const shells = fs.existsSync(cache)
		? fs
				.readdirSync(cache)
				.filter((d) => d.startsWith("chromium_headless_shell-"))
				.sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]))
		: [];
	for (const dir of shells) {
		const exe = path.join(
			cache,
			dir,
			"chrome-headless-shell-linux64",
			"chrome-headless-shell",
		);
		if (fs.existsSync(exe)) return exe;
	}
	throw new Error(
		"No Chromium found. Run: pnpm --filter @vitest/browser-playwright exec playwright install chromium-headless-shell",
	);
};

export const launchBrowser = async () => {
	const { chromium } = loadPlaywright();
	const executablePath = resolveExecutable(chromium);
	const browser = await chromium.launch(
		executablePath ? { executablePath } : {},
	);
	return {
		browser,
		executablePath: executablePath ?? chromium.executablePath(),
	};
};

export const storyUrl = (port, id) =>
	`http://127.0.0.1:${port}/iframe.html?id=${id}&viewMode=story`;
export const managerUrl = (port, id) =>
	`http://127.0.0.1:${port}/?path=/story/${id}`;

export const watchErrors = (page) => {
	const errors = [];
	page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(`console: ${m.text()}`);
	});
	return errors;
};

export const nodeBoxes = (scope) =>
	scope.locator(".react-flow__node").evaluateAll((els) =>
		els.map((el) => {
			const r = el.getBoundingClientRect();
			return {
				id: el.dataset.id,
				x: Math.round(r.x),
				y: Math.round(r.y),
				w: Math.round(r.width),
				h: Math.round(r.height),
			};
		}),
	);

// ELK runs async after React Flow measures nodes. Layout is done when every
// node has left the origin and positions hold still across two samples.
export const waitForLayout = async (scope, { timeout = 30000 } = {}) => {
	await scope
		.locator(".react-flow__node")
		.first()
		.waitFor({ state: "visible", timeout });
	const deadline = Date.now() + timeout;
	let previous = "";
	while (Date.now() < deadline) {
		const boxes = await nodeBoxes(scope);
		const key = JSON.stringify(boxes);
		const distinct = new Set(boxes.map((b) => `${b.x},${b.y}`)).size;
		if (key === previous && distinct === boxes.length) return boxes;
		previous = key;
		await new Promise((r) => setTimeout(r, 400));
	}
	throw new Error("layout did not settle: nodes overlap or keep moving");
};

export const overlaps = (a, b) =>
	a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export const boxOf = async (locator) => {
	const r = await locator.boundingBox();
	if (!r) throw new Error(`no bounding box for ${locator}`);
	return { x: r.x, y: r.y, w: r.width, h: r.height };
};

export const parsePath = (d) => {
	const commands = d.match(/[A-Za-z]/g) ?? [];
	const unsupported = commands.filter((c) => !"MLCQ".includes(c));
	if (unsupported.length)
		throw new Error(
			`parsePath reads absolute M/L/C/Q only, got ${[...new Set(unsupported)].join("")} in "${d.slice(0, 60)}"`,
		);
	const nums = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
	const points = [];
	for (let i = 0; i + 1 < nums.length; i += 2)
		points.push({ x: nums[i], y: nums[i + 1] });
	return { commands, points };
};
