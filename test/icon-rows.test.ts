import { describe, expect, test } from "bun:test";
import { iconRows } from "../src/ui/icon-rows";

function anchor(id: string, top: number, height = 24) {
	return { id, isResolved: false, top, bottom: top + height };
}

describe("iconRows (RF-10)", () => {
	test("one icon for the comments on the same line, in the order of the text", () => {
		const rows = iconRows([anchor("a", 100), anchor("b", 102, 20), anchor("c", 200)]);
		expect(rows.map((row) => row.ids)).toEqual([["a", "b"], ["c"]]);
	});

	test("a lone icon has the full touch area, centred on its line", () => {
		expect(iconRows([anchor("a", 100)])).toEqual([{ ids: ["a"], isResolved: false, top: 90, height: 44, center: 22 }]);
	});

	test("icons on consecutive lines never overlap", () => {
		const [first, second] = iconRows([anchor("a", 100), anchor("b", 124)]);
		expect(first && first.top + first.height).toBe(124);
		expect(second).toEqual({ ids: ["b"], isResolved: false, top: 124, height: 34, center: 12 });
	});

	test("a line looks resolved only when all its comments are", () => {
		const resolved = (id: string, top: number) => ({ ...anchor(id, top), isResolved: true });
		const rows = iconRows([
			resolved("a", 100),
			resolved("b", 100),
			resolved("c", 200),
			anchor("d", 200),
		]);
		expect(rows.map((row) => row.isResolved)).toEqual([true, false]);
	});

	test("no comments, no icons", () => {
		expect(iconRows([])).toEqual([]);
	});
});
