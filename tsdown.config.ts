import { defineConfig } from "tsdown";

export default defineConfig({
	platform: "neutral",
	dts: true,
	exports: true,
	deps: {
		alwaysBundle: ["@xyflow/react/dist/style.css"],
	},
	css: {
		inject: false,
	},
});
