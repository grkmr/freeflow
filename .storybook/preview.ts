import { definePreview } from "@storybook/react-vite";

import "@xyflow/react/dist/style.css";
import "../stories/style.css";

export default definePreview({
	addons: [],
	parameters: { layout: "fullscreen" },
});
