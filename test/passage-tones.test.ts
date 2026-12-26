import { describe, expect, test } from "bun:test";
import { hiddenRanges } from "../src/comments/hidden-ranges";
import { passageTones } from "../src/comments/passage-tones";
import { parseComments, passageOf } from "../src/format/parse";
import { matchRanges, overlaps } from "../src/format/ranges";
import { comment, run } from "./helpers";

function tones(doc: string, text: string): string[] {
	const commented = comment(doc, text);
	return parseComments(commented).flatMap((item) => {
		const passage = passageOf(item);
		// Simple cases only: in the app the highlights come from Obsidian.
		const highlights = matchRanges(commented, /==\S[^\n]*?\S?==/g).filter((range) =>
			overlaps(range, passage),
		);
		return passageTones(commented, passage, highlights).map(
			({ from, to, tone }) => `${tone}:${commented.slice(from, to)}`,
		);
	});
}

describe("style table of the spec", () => {
	test.each([
		["uno testo due", "uno testo due", ["full:uno testo due"]],
		["uno ==parola== due", "uno ==parola== due", ["soft:uno ", "soft: due"]],
		["un ==testo tutto== qui", "==testo tutto==", []],
		["un ==testo tutto== qui", "testo", []],
		["un ==testo tutto== qui", "un ==testo", ["soft:un "]],
		["==a== ==b==", "==a== ==b==", []],
	])("%j, commenting %j", (doc, text, expected) => {
		expect(tones(doc, text)).toEqual(expected);
	});
});

test("hiding the markup leaves exactly the original note", () => {
	for (const note of ["Uno due\n\nFine", "- Voce\n- Altra", "Solo", "# T\nUno ==due==\n"]) {
		const word = note.match(/[A-Z][a-z]+/)?.[0] ?? note;
		const doc = comment(note, word);
		const visible = run(doc, () =>
			hiddenRanges(doc, parseComments(doc)).map((range) => ({ ...range, insert: "" })),
		);
		expect(visible).toBe(note);
	}
});

test("a conversation at the top of the note hides its own line", () => {
	const doc = "<!--co:x1 status:open\nme: a\n-->\nTesto";
	const [range] = hiddenRanges(doc, parseComments(doc));
	expect(doc.slice(range?.to)).toBe("Testo");
});
