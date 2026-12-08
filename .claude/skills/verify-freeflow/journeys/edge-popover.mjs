import { boxOf, nodeBoxes, storyUrl, waitForLayout } from "../scripts/lib.mjs";

const PAY = "Charges the card via the payment service.";
const PUBLISH = "An OrderCreated event is published to the queue.";

export default async ({ page, port, step, expect }) => {
	const labels = page.locator(".react-flow__edgelabel-renderer");
	const dialogs = page.getByRole("dialog");
	const payDialog = page.getByRole("dialog", { name: "checkout to payment" });
	const gone = (loc) => loc.waitFor({ state: "detached", timeout: 3000 });

	// A pane point that sits inside no node, so a click there is "outside".
	const emptyPoint = async () => {
		const boxes = await nodeBoxes(page);
		for (let y = 20; y < 840; y += 40)
			for (let x = 1260; x > 60; x -= 40)
				if (
					!boxes.some(
						(b) =>
							x >= b.x - 10 &&
							x <= b.x + b.w + 10 &&
							y >= b.y - 10 &&
							y <= b.y + b.h + 10,
					)
				)
					if (
						!(await labels.evaluate(
							(el, [px, py]) =>
								el.ownerDocument.elementFromPoint(px, py)?.closest("button"),
							[x, y],
						))
					)
						return { x, y };
		throw new Error("no empty pane point");
	};

	await step("open Shop and wait for layout", async () => {
		await page.goto(storyUrl(port, "freeflow--shop"));
		await waitForLayout(page, { timeout: 60000 });
		return "28 nodes laid out";
	});

	await step(
		"click the 'pay' label: popover opens beside the click",
		async () => {
			const button = labels.getByRole("button", { name: "pay" });
			const b = await boxOf(button);
			await button.click();
			await payDialog.waitFor();
			const text = await payDialog.textContent();
			expect(
				text.includes("checkout → payment") && text.includes(PAY),
				`dialog text: ${text}`,
			);
			const focused = await payDialog.evaluate(
				(d) => d === document.activeElement,
			);
			expect(focused, "dialog did not take focus");
			const d = await boxOf(payDialog);
			const near =
				Math.abs(d.x - (b.x + b.w / 2)) < d.w + 40 &&
				Math.abs(d.y - (b.y + b.h / 2)) < d.h + 40;
			expect(near, `dialog at ${d.x},${d.y} far from label at ${b.x},${b.y}`);
			return "dialog 'checkout to payment' shows the description and has focus";
		},
	);

	await step("press Escape: popover closes", async () => {
		await page.keyboard.press("Escape");
		await gone(payDialog);
		return "no dialog";
	});

	await step(
		"click a point on the orders to queue edge line: its popover opens",
		async () => {
			const pt = await page
				.getByRole("group", { name: "Edge from orders to queue" })
				.locator("path.react-flow__edge-interaction")
				.evaluate((p) => {
					const at = p.getPointAtLength(p.getTotalLength() * 0.25);
					const m = p.getScreenCTM();
					return {
						x: at.x * m.a + at.y * m.c + m.e,
						y: at.x * m.b + at.y * m.d + m.f,
					};
				});
			await page.mouse.click(pt.x, pt.y);
			const dialog = page.getByRole("dialog", { name: "orders to queue" });
			await dialog.waitFor();
			expect(
				(await dialog.textContent()).includes(PUBLISH),
				"wrong description",
			);
			return `opened from the edge path at ${Math.round(pt.x)},${Math.round(pt.y)}`;
		},
	);

	await step(
		"click 'pay' while another popover is open: exactly one popover, the new one",
		async () => {
			await labels.getByRole("button", { name: "pay" }).click();
			await payDialog.waitFor();
			const n = await dialogs.count();
			expect(n === 1, `${n} dialogs open`);
			return "only 'checkout to payment' is open";
		},
	);

	await step("click empty canvas: popover closes", async () => {
		const p = await emptyPoint();
		await page.mouse.click(p.x, p.y);
		await gone(payDialog);
		return `clicked empty pane at ${p.x},${p.y}`;
	});

	await step("drag the canvas while open: popover closes on pan", async () => {
		await labels.getByRole("button", { name: "pay" }).click();
		await payDialog.waitFor();
		const p = await emptyPoint();
		await page.mouse.move(p.x, p.y);
		await page.mouse.down();
		await page.mouse.move(p.x - 120, p.y + 60, { steps: 8 });
		await page.mouse.up();
		await gone(payDialog);
		return "panned 120px; dialog gone";
	});

	await step(
		"focus 'pay' and press Enter: popover opens anchored to the label",
		async () => {
			await waitForLayout(page);
			const button = labels.getByRole("button", { name: "pay" });
			await button.focus();
			await page.keyboard.press("Enter");
			await payDialog.waitFor();
			const [b, d] = [await boxOf(button), await boxOf(payDialog)];
			const near =
				Math.abs(d.x - (b.x + b.w / 2)) < d.w + 40 &&
				Math.abs(d.y - (b.y + b.h / 2)) < d.h + 40;
			expect(near, `dialog at ${d.x},${d.y} far from label at ${b.x},${b.y}`);
			await page.keyboard.press("Escape");
			await gone(payDialog);
			return "keyboard-opened dialog sits next to the label";
		},
	);

	await step(
		"the 'submit' label (no description) is plain text, not a button",
		async () => {
			const asButton = await labels
				.getByRole("button", { name: "submit" })
				.count();
			const asText = await labels.getByText("submit", { exact: true }).count();
			expect(
				asButton === 0 && asText === 1,
				`button ${asButton}, text ${asText}`,
			);
			return "'submit' renders, not clickable";
		},
	);
};
