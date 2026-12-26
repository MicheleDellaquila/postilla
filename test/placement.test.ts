import { describe, expect, test } from "bun:test";
import { placeButton, placePopup, popupWidth, type Rect } from "../src/ui/placement";

const pane: Rect = { left: 0, top: 50, right: 744, bottom: 1000 };
const button = { width: 200, height: 44 };

describe("placeButton", () => {
	test("sits below the selection, clear of the handle", () => {
		const at = placeButton({ left: 200, top: 300, right: 400, bottom: 324 }, pane, button);
		expect(at).toEqual({ left: 200, top: 344 });
	});

	test("leaves room for the system menu when that has to open below", () => {
		const at = placeButton({ left: 200, top: 60, right: 400, bottom: 84 }, pane, button);
		expect(at.top).toBe(84 + 20 + 60);
	});

	test("moves above the system menu when there is no room below", () => {
		const selection = { left: 200, top: 950, right: 400, bottom: 974 };
		const at = placeButton(selection, pane, button);
		expect(at.top + button.height).toBeLessThanOrEqual(selection.top - 60);
	});

	test("stays inside the pane at both sides", () => {
		const y = { top: 300, bottom: 324 };
		expect(placeButton({ left: 0, right: 20, ...y }, pane, button).left).toBe(8);
		expect(placeButton({ left: 730, right: 744, ...y }, pane, button).left).toBe(744 - 8 - 200);
	});

	test("stays reachable when the selection fills the pane", () => {
		const at = placeButton({ left: 0, top: -500, right: 744, bottom: 2000 }, pane, button);
		expect(at).toEqual({ left: 536, top: 1000 - 8 - 44 });
	});
});

describe("popup", () => {
	const size = { width: 340, height: 200 };

	test("shrinks in a narrow pane", () => {
		expect(popupWidth(pane)).toBe(340);
		expect(popupWidth({ ...pane, right: 320 })).toBe(288);
	});

	test("opens below, or above when below does not fit", () => {
		const x = { left: 100, right: 200 };
		expect(placePopup({ ...x, top: 300, bottom: 324 }, pane, size).top).toBe(332);
		expect(placePopup({ ...x, top: 900, bottom: 924 }, pane, size).top).toBe(900 - 8 - 200);
	});

	test("never leaves the visible area, even with the keyboard open", () => {
		for (const bottom of [180, 260, 420, 700]) {
			const bounds = { ...pane, bottom };
			for (let top = -400; top < 1200; top += 37) {
				const at = placePopup({ left: 700, top, right: 744, bottom: top + 24 }, bounds, size);
				const height = Math.min(size.height, at.maxHeight);
				expect(at.top).toBeGreaterThanOrEqual(bounds.top + 8);
				expect(at.top + height).toBeLessThanOrEqual(bounds.bottom - 8);
				expect(at.left + size.width).toBeLessThanOrEqual(bounds.right - 16);
			}
		}
	});
});
