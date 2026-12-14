#!/usr/bin/env node
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
	ARTIFACTS,
	REPO,
	artifactsDir,
	launchBrowser,
	parseArgs,
	readInstance,
	sessionOf,
	sessionPids,
	stateDir,
	storyUrl,
	waitForLayout,
	watchErrors,
} from "./lib.mjs";

const JOURNEYS = path.join(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
	"journeys",
);
const PROBE_STORY = "layout-elk--down";
const { flags, rest, port } = parseArgs(process.argv.slice(3));
const command = process.argv[2];

const portTaken = (p) =>
	new Promise((resolve) => {
		const s = net.connect(p, "127.0.0.1");
		s.once("connect", () => (s.destroy(), resolve(true)));
		s.once("error", () => resolve(false));
	});

const listenerPid = (p) => {
	const out = execFileSync("ss", ["-ltnpH", `sport = :${p}`], {
		encoding: "utf8",
	});
	return Number(out.match(/pid=(\d+)/)?.[1]) || null;
};

const fetchIndex = async () => {
	const res = await fetch(`http://127.0.0.1:${port}/index.json`);
	if (!res.ok) throw new Error(`index.json ${res.status}`);
	return Object.keys((await res.json()).entries);
};

const doctor = async () => {
	const checks = [];
	const ok = (name, pass, detail) => checks.push({ name, pass, detail });
	const inst = readInstance(port);
	ok(
		"instance file",
		Boolean(inst),
		inst ? stateDir(port) : "run launch first",
	);
	if (inst) {
		const pids = sessionPids(inst.sid);
		ok(
			"session alive",
			pids.length > 0,
			`sid ${inst.sid}, ${pids.length} processes`,
		);
		const pid = (() => {
			try {
				return listenerPid(port);
			} catch {
				return null;
			}
		})();
		ok(
			"port owned by us",
			pid !== null && sessionOf(pid) === inst.sid,
			`listener pid ${pid}`,
		);
		const head = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
			cwd: REPO,
			encoding: "utf8",
		}).trim();
		ok(
			"checkout matches launch",
			inst.repo === REPO && inst.head === head,
			`${inst.repo}@${inst.head} vs ${REPO}@${head}`,
		);
	}
	let stories = [];
	try {
		stories = await fetchIndex();
	} catch (e) {
		ok("index.json", false, e.message);
	}
	if (stories.length) ok("index.json", true, stories.join(" "));
	ok("probe story listed", stories.includes(PROBE_STORY), PROBE_STORY);
	if (stories.includes(PROBE_STORY)) {
		const { browser, executablePath } = await launchBrowser();
		ok("chromium", true, executablePath);
		const page = await browser.newPage();
		const errors = watchErrors(page);
		try {
			await page.goto(storyUrl(port, PROBE_STORY));
			const boxes = await waitForLayout(page, { timeout: 60000 });
			ok(
				`${PROBE_STORY} renders and lays out`,
				boxes.length > 0,
				`${boxes.length} nodes`,
			);
		} catch (e) {
			ok(`${PROBE_STORY} renders and lays out`, false, e.message);
		}
		ok("no page errors", errors.length === 0, errors.join(" | ") || "none");
		await browser.close();
	}
	for (const c of checks)
		console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}  (${c.detail})`);
	return checks.every((c) => c.pass);
};

const launch = async () => {
	const existing = readInstance(port);
	if (existing && sessionPids(existing.sid).length) {
		console.log(`already running: sid ${existing.sid} on ${port}`);
		return doctor();
	}
	if (await portTaken(port)) {
		console.error(
			`port ${port} is in use by something this skill did not start. Pick another: --port N`,
		);
		return false;
	}
	const dir = stateDir(port);
	fs.rmSync(dir, { recursive: true, force: true });
	fs.mkdirSync(dir, { recursive: true });
	const log = fs.openSync(path.join(dir, "storybook.log"), "w");
	const child = spawn(
		"pnpm",
		["exec", "storybook", "dev", "-p", String(port), "--ci", "--exact-port"],
		{ cwd: REPO, detached: true, stdio: ["ignore", log, log] },
	);
	child.unref();
	const head = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
		cwd: REPO,
		encoding: "utf8",
	}).trim();
	fs.writeFileSync(
		path.join(dir, "instance.json"),
		JSON.stringify(
			{
				sid: child.pid,
				port,
				repo: REPO,
				head,
				startedAt: new Date().toISOString(),
			},
			null,
			2,
		),
	);
	console.log(
		`started sid ${child.pid}, log ${path.join(dir, "storybook.log")}`,
	);
	const deadline = Date.now() + 120000;
	while (Date.now() < deadline) {
		if (!sessionPids(child.pid).length) {
			console.error("storybook exited. Tail of log:");
			console.error(
				fs.readFileSync(path.join(dir, "storybook.log"), "utf8").slice(-2000),
			);
			return false;
		}
		try {
			if ((await fetchIndex()).length) break;
		} catch {}
		await new Promise((r) => setTimeout(r, 500));
	}
	return doctor();
};

const cleanup = async () => {
	const inst = readInstance(port);
	if (!inst) {
		console.log(`nothing launched on ${port}`);
		return true;
	}
	const signal = (sig) => {
		for (const pid of sessionPids(inst.sid)) {
			try {
				process.kill(pid, sig);
			} catch {}
		}
	};
	signal("SIGTERM");
	for (let i = 0; i < 20 && sessionPids(inst.sid).length; i++)
		await new Promise((r) => setTimeout(r, 250));
	if (sessionPids(inst.sid).length) signal("SIGKILL");
	fs.rmSync(stateDir(port), { recursive: true, force: true });
	const free = !(await portTaken(port));
	console.log(
		`stopped sid ${inst.sid} (${sessionPids(inst.sid).length} left); port ${port} ${free ? "free" : "STILL IN USE"}`,
	);
	console.log(`artifacts kept in ${ARTIFACTS}`);
	return free;
};

const run = async () => {
	const names =
		rest.length === 0 || rest[0] === "all"
			? fs
					.readdirSync(JOURNEYS)
					.filter((f) => f.endsWith(".mjs"))
					.map((f) => f.slice(0, -4))
			: rest;
	const runId =
		flags["run-id"] ?? new Date().toISOString().replace(/[:.]/g, "-");
	const { browser } = await launchBrowser();
	let allPass = true;
	for (const name of names) {
		const out = path.join(artifactsDir(runId), name);
		fs.mkdirSync(out, { recursive: true });
		const steps = [];
		const context = await browser.newContext({
			viewport: { width: 1280, height: 860 },
		});
		const page = await context.newPage();
		const errors = watchErrors(page);
		let shot = 0;
		const step = async (action, fn) => {
			const entry = { action };
			try {
				entry.result = (await fn()) ?? "ok";
				entry.pass = true;
			} catch (e) {
				entry.pass = false;
				entry.result = e.message.split("\n")[0];
			}
			entry.screenshot = `${String(++shot).padStart(2, "0")}.png`;
			await page
				.screenshot({ path: path.join(out, entry.screenshot) })
				.catch(() => {});
			steps.push(entry);
			console.log(
				`  ${entry.pass ? "PASS" : "FAIL"}  ${action}  ->  ${typeof entry.result === "string" ? entry.result : JSON.stringify(entry.result)}`,
			);
			return entry.pass;
		};
		const expect = (cond, message) => {
			if (!cond) throw new Error(message);
		};
		console.log(`journey ${name}`);
		const mod = await import(
			pathToFileURL(path.join(JOURNEYS, `${name}.mjs`)).href
		);
		try {
			await mod.default({ page, port, out, step, expect });
		} catch (e) {
			steps.push({ action: "journey crashed", pass: false, result: e.message });
			console.log(`  FAIL  journey crashed -> ${e.message}`);
		}
		const aria = await page
			.locator("body")
			.ariaSnapshot()
			.catch((e) => `aria snapshot failed: ${e.message}`);
		fs.writeFileSync(path.join(out, "final.aria.yaml"), aria);
		const pass = steps.every((s) => s.pass) && errors.length === 0;
		if (errors.length)
			console.log(`  FAIL  page errors -> ${errors.join(" | ")}`);
		fs.writeFileSync(
			path.join(out, "result.json"),
			JSON.stringify(
				{ journey: name, pass, port, url: page.url(), errors, steps },
				null,
				2,
			),
		);
		allPass &&= pass;
		await context.close();
	}
	await browser.close();
	console.log(
		`\n${allPass ? "PASS" : "FAIL"}  evidence in ${artifactsDir(runId)}`,
	);
	return allPass;
};

const commands = { launch, doctor, run, cleanup };
if (!commands[command]) {
	console.error(
		[
			"usage:",
			"  sb.mjs launch  [--port N]                                start a Storybook dev server we own",
			"  sb.mjs doctor  [--port N]                                read-only health check of that server",
			"  sb.mjs run     <journey...|all> [--port N] [--run-id ID]  drive journeys, keep evidence",
			"  sb.mjs cleanup [--port N]                                stop what launch started, keep artifacts",
		].join("\n"),
	);
	process.exit(2);
}
process.exit((await commands[command]()) ? 0 : 1);
