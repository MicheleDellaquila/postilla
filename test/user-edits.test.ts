import { describe, expect, test } from "bun:test";
import { applyChanges, type Change } from "../src/comments/changes";
import { cutText, textToPaste, textWithoutComments, type CutText } from "../src/comments/cut-text";
import { hiddenRanges } from "../src/comments/hidden-ranges";
import { lostComments } from "../src/comments/lost-comments";
import { draggedTexts, followTextEdit, followVisibleEdit } from "../src/comments/user-edits";
import { parseComments, passageOf } from "../src/format/parse";
import { comment, passages, rangeOf } from "./helpers";

const NOTE = "Il progetto parte a gennaio con noi.\nAltra riga.\n\nFine.\n";

function edit(doc: string, change: Change, { cursor = change.from, pasted = [] as CutText[] } = {}): string {
	const comments = parseComments(doc);
	return followVisibleEdit({ doc, comments, changes: [change], cursors: [cursor] }, pasted).reduce(applyChanges, doc);
}

function visible(doc: string): string {
	return applyChanges(doc, hiddenRanges(doc, parseComments(doc)).map((range) => ({ ...range, insert: "" })));
}

function replace(doc: string, text: string, insert: string): string {
	return edit(doc, { ...rangeOf(doc, text), insert });
}

function cut(doc: string, text: string) {
	const range = rangeOf(doc, text);
	const lost = lostComments(doc, parseComments(doc), [{ ...range, insert: "" }]);
	return { rest: replace(doc, text, ""), cut: cutText(doc, range, lost) };
}

describe("deleting commented text", () => {
	const doc = comment(NOTE, "parte a gennaio");

	test("all of it takes the comment away (RF-18)", () => {
		expect(replace(doc, "parte a gennaio", "")).toBe(NOTE.replace("parte a gennaio", ""));
	});

	test("some of it keeps the comment on the rest (RF-19)", () => {
		expect(passages(replace(doc, "parte a ", ""))).toEqual(["gennaio"]);
		const across = { from: doc.indexOf("progetto"), to: doc.indexOf("a gennaio"), insert: "" };
		expect(passages(edit(doc, across))).toEqual(["a gennaio"]);
	});

	test("rewriting it keeps the comment on the new text", () => {
		expect(passages(replace(doc, "parte a gennaio", "slitta"))).toEqual(["slitta"]);
		const wider = { from: 0, to: doc.indexOf(" con noi"), insert: "Si parte" };
		expect(edit(doc, wider)).toBe("Si parte con noi.\nAltra riga.\n\nFine.\n");
	});

	test("rewriting it works the same when the selection takes the markers too", () => {
		const id = parseComments(doc)[0]?.id ?? "";
		const whole = { from: doc.indexOf("<!--c:"), to: rangeOf(doc, `<!--/c:${id}-->`).to };
		expect(passages(edit(doc, { ...whole, insert: "slitta" }))).toEqual(["slitta"]);
	});

	test("text typed over the end of it and more stays out of the comment", () => {
		const range = { from: doc.indexOf("a gennaio"), to: doc.indexOf("noi"), insert: "senza " };
		const result = edit(doc, range);
		expect(passages(result)).toEqual(["parte "]);
		expect(visible(result)).toBe(NOTE.replace("a gennaio con ", "senza "));
	});

	test("backspace and delete go past the hidden markers", () => {
		const id = parseComments(doc)[0]?.id ?? "";
		const close = rangeOf(doc, `<!--/c:${id}-->`);
		expect(passages(edit(doc, { ...close, insert: "" }, { cursor: close.to }))).toEqual(["parte a gennai"]);
		expect(visible(edit(doc, { ...close, insert: "" }))).toBe(NOTE.replace(" con", "con"));
	});

	test("works in source mode, where the markup stays visible", () => {
		const changes = [{ ...rangeOf(doc, "parte a gennaio"), insert: "" }];
		const result = followTextEdit({ doc, comments: parseComments(doc), changes, cursors: [] }, []);
		expect(result.reduce(applyChanges, doc)).toBe(NOTE.replace("parte a gennaio", ""));
	});
});

describe("lines around a hidden conversation", () => {
	const doc = comment("Uno due\n\nTre\n", "due");

	test("joining two paragraphs moves it below them", () => {
		const blank = doc.lastIndexOf("\n\nTre");
		const joined = edit(doc, { from: blank, to: blank + 2, insert: "" }, { cursor: blank + 2 });
		expect(visible(joined)).toBe("Uno dueTre\n");
		expect(joined).toMatch(/due<!--\/c:\w+-->Tre\n<!--co:[\s\S]*\n-->\n$/);
	});

	test("typing never lands in it", () => {
		const inside = doc.indexOf("Quale");
		const typed = edit(doc, { from: inside, to: inside, insert: "!" });
		expect(visible(typed)).toBe("Uno due!\n\nTre\n");
	});

	test("a command on many lines does not write in it", () => {
		const starts = [...doc.matchAll(/^/gm)].map(({ index }) => ({ from: index, to: index, insert: "> " }));
		const steps = followVisibleEdit({ doc, comments: parseComments(doc), changes: starts, cursors: [] }, []);
		expect(visible(steps.reduce(applyChanges, doc))).toBe("> Uno due\n> \n> Tre\n> ");
	});

	test("cutting the whole line leaves no blank line behind", () => {
		const alone = comment("Uno\nDue\n\nTre\n", "Due");
		const line = { from: 4, to: alone.indexOf("\n<!--co:") + 1, insert: "" };
		expect(edit(alone, line)).toBe("Uno\n\nTre\n");
	});

	test("a marker that now starts its line gets the guard", () => {
		expect(edit(doc, { from: 0, to: 4, insert: "" })).toMatch(/^\u200b<!--c:/);
	});
});

describe("cut and paste (RF-20)", () => {
	const doc = comment(comment(NOTE, "parte a gennaio"), "noi");
	const before = parseComments(doc);

	test("the comment comes back with its text, untouched", () => {
		const { rest, cut: text } = cut(doc, "Fine.");
		expect(text.comments).toEqual([]);
		const start = { from: 0, to: doc.indexOf("\nAltra"), insert: "" };
		const removed = edit(doc, start);
		const moved = cutText(doc, start, lostComments(doc, before, [start]));
		expect(rest).not.toBe(doc);
		expect(removed).toBe("\nAltra riga.\n\nFine.\n");
		expect(moved.text).toBe("Il progetto parte a gennaio con noi.");
		const end = removed.length;
		const pasted = edit(removed, { from: end, to: end, insert: moved.text }, { pasted: [moved] });
		expect(passages(pasted)).toEqual(["parte a gennaio", "noi"]);
		expect(parseComments(pasted).map(({ id, thread, quote }) => ({ id, thread, quote }))).toEqual(
			before.map(({ id, thread, quote }) => ({ id, thread, quote })),
		);
		const again = edit(pasted, { from: 0, to: 0, insert: moved.text }, { pasted: [moved] });
		expect(parseComments(again)).toHaveLength(2);
	});

	test("where a comment cannot live, only the text is pasted", () => {
		const code = `${doc}\n\`\`\`\n\n\`\`\`\n`;
		const { rest, cut: text } = cut(code, "parte a gennaio");
		const at = rest.lastIndexOf("\n```");
		expect(passages(edit(rest, { from: at, to: at, insert: text.text }, { pasted: [text] }))).toEqual(["noi"]);
	});

	test.each([
		["- [ ] Uno due", "3. [ ] Uno due"],
		["- [ ] Uno due", "- [x] Uno due\n"],
		["- Uno due", "- [ ] Uno due"],
		["- [ ] Uno due", "Uno due"],
		["- Prima\n- Uno due", "  - Prima\n  - Uno due"],
	])("%j pasted as %j keeps its comment", (original, pasted) => {
		const list = comment(`${original}\n\nFine.\n`, "Uno due");
		const range = { from: 0, to: list.indexOf("\n<!--co:"), insert: "" };
		const moved = cutText(list, range, lostComments(list, parseComments(list), [range]));
		const result = edit("Fine.\n\n", { from: 7, to: 7, insert: pasted }, { pasted: [moved] });
		expect(passages(result)).toEqual(["Uno due"]);
		expect(visible(result)).toBe(`Fine.\n\n${pasted}`);
	});

	test("a different text does not get the comment", () => {
		const { rest, cut: text } = cut(doc, "parte a gennaio");
		const at = rest.length;
		expect(passages(edit(rest, { from: at, to: at, insert: "parte a marzo" }, { pasted: [text] }))).toEqual(["noi"]);
	});

	test("hidden markup taken by Obsidian's own cut and copy is not pasted", () => {
		const { cut: text } = cut(doc, "parte a gennaio");
		const line = doc.slice(0, doc.indexOf("\n"));
		const ids = before.map(({ id }) => id);
		expect(textToPaste(line, ids, [])).toBe("Il progetto parte a gennaio con noi.");
		expect(textToPaste(line, [], [])).toBe("Il progetto parte a gennaio con noi.");
		expect(passages(textToPaste(doc, [], [text]))).toEqual(["noi"]);
		expect(textToPaste(doc, [], [])).toBe(doc);
	});

	test("dragging moves the comment too", () => {
		const range = rangeOf(doc, "parte a gennaio");
		const changes = [{ ...range, insert: "" }, { from: doc.length, to: doc.length, insert: "parte a gennaio" }];
		const move = { doc, comments: before, changes, cursors: [] };
		const moved = followVisibleEdit(move, draggedTexts(move)).reduce(applyChanges, doc);
		expect(visible(moved)).toBe("Il progetto  con noi.\nAltra riga.\n\nFine.\nparte a gennaio");
		expect(passages(moved).sort()).toEqual(["noi", "parte a gennaio"]);
	});

	test("a copy never carries the comments", () => {
		const ids = new Set(before.map(({ id }) => id));
		expect(textWithoutComments(doc, ids)).toBe(NOTE);
		expect(textWithoutComments(doc, new Set())).toBe(doc);
	});
});

/** Every selection a user can make, deleted and replaced, on notes full of comments. */
const HOSTILE = {
	paragraphs: comment(comment(comment("Uno due\ntre\n\nQuattro cinque\n\n- sei\n- sette\n", "tre\n\nQuattro"), "Uno"), "sei"),
	adjacent: comment(comment(comment("ab cd\n\nef", "ab"), " cd"), "ef"),
	emoji: comment("# 👩‍🚀 a\n> b 👍🏽\n\nc\n", "b 👍🏽"),
};

test.each(Object.entries(HOSTILE))("any edit of %s changes only the text it covers", (_name, doc) => {
	const hidden = hiddenRanges(doc, parseComments(doc));
	const isVisible = (at: number) => !hidden.some(({ from, to }) => at > from && at < to);
	const positions = [...doc, ""].reduce<number[]>((all, character) => [...all, (all[all.length - 1] ?? 0) + character.length], [0])
		.filter((at) => at <= doc.length && isVisible(at));
	const toVisible = (at: number) => at - hidden.reduce((sum, { from, to }) => sum + Math.max(0, Math.min(at, to) - from), 0);
	for (const from of positions) {
		for (const to of positions.filter((at) => at >= from)) {
			for (const insert of ["", "X", "x\n\ny"]) {
				if (toVisible(from) === toVisible(to) && insert === "") continue;
				const text = visible(doc);
				const result = edit(doc, { from, to, insert });
				const expected = text.slice(0, toVisible(from)) + insert + text.slice(toVisible(to));
				if (visible(result) !== expected) throw new Error(JSON.stringify({ from, to, insert, result, expected }));
				expectWhole(doc, result);
			}
		}
	}
});

/** Each comment is either complete, with the same conversation, or entirely gone. */
function expectWhole(before: string, after: string): void {
	const bodies = new Map(parseComments(before).map(({ id, bodies: [body] }) => [id, before.slice(body?.from, body?.to)]));
	for (const item of parseComments(after)) {
		const [body] = item.bodies;
		const { from, to } = passageOf(item);
		const isWhole = item.opens.length === 1 && item.closes.length === 1 && item.bodies.length === 1 && from < to;
		if (!isWhole || after.slice(body?.from, body?.to) !== bodies.get(item.id)) throw new Error(JSON.stringify(after));
	}
}
