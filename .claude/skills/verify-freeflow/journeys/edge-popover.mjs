import { boxOf, nodeBoxes, storyUrl, waitForLayout } from "../scripts/lib.mjs";

export default async ({ page, port, step, expect }) => {
	const labels = page.locator(".react-flow__edgelabel-renderer");
	const dialogs = page.getByRole("dialog");
	const dialog = (from, to) =>
		page.getByRole("dialog", { name: `${from} to ${to}` });
	const gone = (loc) => loc.waitFor({ state: "detached", timeout: 3000 });
	const near = (d, b) =>
		Math.abs(d.x - (b.x + b.w / 2)) < d.w + 40 &&
		Math.abs(d.y - (b.y + b.h / 2)) < d.h + 40;

	// A pane point inside no node and on no label, so a click there is "outside".
	const emptyPoint = async () => {
		const boxes = await nodeBoxes(page);
		const { width, height } = page.viewportSize();
		for (let y = 20; y < height - 20; y += 40)
			for (let x = width - 20; x > 60; x -= 40) {
				const clear = !boxes.some(
					(b) =>
						x >= b.x - 10 &&
						x <= b.x + b.w + 10 &&
						y >= b.y - 10 &&
						y <= b.y + b.h + 10,
				);
				const onLabel = await page.evaluate(
					([px, py]) =>
						Boolean(document.elementFromPoint(px, py)?.closest("button")),
					[x, y],
				);
				if (clear && !onLabel) return { x, y };
			}
		throw new Error("no empty pane point");
	};

	const pay = labels.getByRole("button", { name: "pay" });
	const payDialog = dialog("checkout", "payment");

	await step("open edges--clickable and wait for layout", async () => {
		await page.goto(storyUrl(port, "edges--clickable"));
		await waitForLayout(page, { timeout: 60000 });
		return "6 nodes laid out";
	});

	await step(
		"click the 'pay' label: popover opens beside it with focus",
		async () => {
			const b = await boxOf(pay);
			await pay.click();
			await payDialog.waitFor();
			const text = await payDialog.textContent();
			expect(
				text.includes("checkout → payment") &&
					text.includes("Charges the card via the payment service."),
				`dialog text: ${text}`,
			);
			expect(
				await payDialog.evaluate((d) => d === document.activeElement),
				"dialog did not take focus",
			);
			const d = await boxOf(payDialog);
			expect(
				near(d, b),
				`dialog at ${d.x},${d.y} far from label at ${b.x},${b.y}`,
			);
			return "'checkout to payment' shows its description, focused, next to the label";
		},
	);

	await step("press Escape: popover closes", async () => {
		await page.keyboard.press("Escape");
		await gone(payDialog);
		return "no dialog";
	});

	await step(
		"click the checkout to receipt line (icon-only edge): its popover opens",
		async () => {
			const pt = await page
				.getByRole("group", { name: "Edge from checkout to receipt" })
				.locator("path.react-flow__edge-interaction")
				.evaluate((p) => {
					const at = p.getPointAtLength(p.getTotalLength() * 0.2);
					const m = p.getScreenCTM();
					return {
						x: at.x * m.a + at.y * m.c + m.e,
						y: at.x * m.b + at.y * m.d + m.f,
					};
				});
			await page.mouse.click(pt.x, pt.y);
			const receipt = dialog("checkout", "receipt");
			await receipt.waitFor();
			expect(
				(await receipt.textContent()).includes("A receipt is emailed"),
				"wrong description",
			);
			return `opened from the edge line at ${Math.round(pt.x)},${Math.round(pt.y)}`;
		},
	);

	await step(
		"click 'pay' while another popover is open: only the new one stays",
		async () => {
			await pay.click();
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
		await pay.click();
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
			await pay.focus();
			await page.keyboard.press("Enter");
			await payDialog.waitFor();
			const [b, d] = [await boxOf(pay), await boxOf(payDialog)];
			expect(
				near(d, b),
				`dialog at ${d.x},${d.y} far from label at ${b.x},${b.y}`,
			);
			await page.keyboard.press("Escape");
			await gone(payDialog);
			return "keyboard-opened dialog sits next to the label";
		},
	);

	await step(
		"click 'on risk' (custom warning icon): payment to fraud opens",
		async () => {
			await labels.getByRole("button", { name: "on risk" }).click();
			const fraud = dialog("payment", "fraud");
			await fraud.waitFor();
			expect(
				(await fraud.textContent()).includes("held for review"),
				"wrong description",
			);
			await page.keyboard.press("Escape");
			await gone(fraud);
			return "'payment to fraud' opened from its start label";
		},
	);

	await step(
		"click 'book' (clickIcon null): opens, and the label has no icon",
		async () => {
			const book = labels.getByRole("button", { name: "book" });
			expect(
				(await book.locator("svg").count()) === 0,
				"'book' label shows an icon",
			);
			await book.click();
			const ledger = dialog("payment", "ledger");
			await ledger.waitFor();
			await page.keyboard.press("Escape");
			await gone(ledger);
			return "'payment to ledger' opened from an icon-less label";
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
