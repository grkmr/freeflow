import { storyUrl, waitForLayout } from "../scripts/lib.mjs";

export default async ({ page, port, step, expect }) => {
	const open = async (id) => {
		await page.goto(storyUrl(port, id));
		return waitForLayout(page, { timeout: 60000 });
	};
	const controls = () => page.locator(".react-flow__controls").count();
	const background = () => page.locator(".react-flow__background").count();
	const edges = () =>
		page.locator(".react-flow__edge path.react-flow__edge-path").count();
	const button = (name) => page.getByRole("button", { name, exact: true });

	await step(
		"canvas--default (no children): no background and no controls",
		async () => {
			await open("canvas--default");
			expect((await controls()) === 0, `${await controls()} controls panels`);
			expect((await background()) === 0, `${await background()} backgrounds`);
			expect((await edges()) === 3, `${await edges()} edges, want 3`);
			return "no controls, no background, 3 edges";
		},
	);

	await step(
		"canvas--custom-controls: only the custom controls, with its button",
		async () => {
			await open("canvas--custom-controls");
			expect((await controls()) === 1, `${await controls()} controls panels`);
			expect((await button("Download").count()) === 1, "no Download button");
			expect(
				(await button("Toggle Interactivity").count()) === 0,
				"Toggle Interactivity is shown although the story hides it",
			);
			expect((await background()) === 0, "a background renders");
			expect((await edges()) === 3, `${await edges()} edges, want 3`);
			return "1 controls panel with Download, no background, 3 edges";
		},
	);
};
