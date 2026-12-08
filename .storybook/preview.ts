import { definePreview } from "@storybook/react-vite";

import "../stories/style.css";

export default definePreview({
	addons: [],
	parameters: { layout: "fullscreen" },
});
