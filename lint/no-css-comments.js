import { execFileSync } from "node:child_process";
import fs from "node:fs";

const files = execFileSync("git", ["ls-files", "*.css"], { encoding: "utf8" })
	.split("\n")
	.filter(Boolean);

const hits = files.flatMap((file) =>
	fs
		.readFileSync(file, "utf8")
		.split("\n")
		.flatMap((line, index) =>
			line.includes("/*")
				? [
						`${file}:${index + 1}: Remove this comment. Say it in names, types or checks instead.`,
					]
				: [],
		),
);

if (hits.length > 0) {
	console.error(hits.join("\n"));
	process.exit(1);
}
