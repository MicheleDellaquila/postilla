import { expect, test } from "bun:test";
import { applyChanges, type Change } from "../src/comments/changes";
import { addComment, deleteComment } from "../src/comments/edits";
import { commentableRange } from "../src/comments/selection";
import { CommentError } from "../src/comments/errors";
import { parseComments, passageOf } from "../src/format/parse";
import type { TextRange } from "../src/format/types";
import { MESSAGE } from "./helpers";

const NOTES = {
	text: "---\ntags: a\n---\n# Uno ^t1\n\n\u200bDue **tre** `x y`.\n> - q [[A|b]]\n\n1. r\n   s $a b$ ^k\n\n---\nFine",
	blocks: "Uno\n```js\na\n\nb\n```\nDue\n\n    cod\n\n| a | b |\n|--|--|\n| c | d |\nTre\n\n- v\n\n    w\n",
	inline: "![[f.png]] t [l](u) \\* <b>g</b> $$\n%% n\n\nm %%\n<div>\nh\n</div>\n\n  \n* \n$$\nx\n\ny\n$$\nz",
	commented:
		"\u200b<!--c:aa-->Uno<!--/c:aa--><!--c:bb-->due<!--/c:bb--> tre\n<!--co:aa status:open\nme: 1\n-->\n<!--co:bb status:resolved\nme: 2\n-->\n\nquattro",
};

test.each(Object.entries(NOTES))(
	"every selection in %s is refused or fully reversible (G5)",
	(_name, note) => {
		let accepted = 0;
		for (let from = 0; from <= note.length; from++) {
			for (let to = from; to <= note.length; to++) {
				const changes = tryToAdd(note, from, to);
				if (changes.length === 0) continue;
				accepted++;
				expectStable(note, { from, to });
				expectReversible(note, applyChanges(note, changes));
			}
		}
		expect(accepted).toBeGreaterThan(100);
	},
	60_000,
);

function tryToAdd(note: string, from: number, to: number): Change[] {
	try {
		return addComment(note, { from, to }, MESSAGE);
	} catch (error) {
		if (error instanceof CommentError) return [];
		throw error;
	}
}

/** The popup settles the range on opening, and saving must not move it again. */
function expectStable(note: string, selection: TextRange): void {
	const range = commentableRange(note, selection);
	const again = commentableRange(note, range);
	if (again.from !== range.from || again.to !== range.to) expect(again).toEqual(range);
}

function expectReversible(note: string, commented: string): void {
	const known = new Set(parseComments(note).map((item) => item.id));
	const added = parseComments(commented).find((item) => !known.has(item.id));
	if (!added) throw new Error("Commento non trovato");
	const { from, to } = passageOf(added);
	const passage = commented.slice(from, to);
	if (passage.trim() !== passage || passage === "") throw new Error(`Passaggio: ${passage}`);
	const restored = applyChanges(commented, deleteComment(commented, added.id));
	if (restored !== note) expect(restored).toBe(note);
}
