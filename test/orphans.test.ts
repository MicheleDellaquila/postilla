import { describe, expect, test } from "bun:test";
import { applyChanges } from "../src/comments/changes";
import { refreshQuotes } from "../src/comments/edits";
import { checkOrphans, removeComments } from "../src/comments/orphans";
import { parseComments } from "../src/format/parse";
import { comment, onlyId, passages } from "./helpers";

const NOTE = "Il progetto parte a gennaio con noi.\n\n- [ ] Altra riga\n\nFine.\n";
const NOBODY = new Set<string>();

/** What another app leaves: the conversation is there, the markers are not. */
function withoutMarkers(doc: string): string {
	return doc.replace(/\u200b?<!--\/?c:\w+-->/g, "");
}

function outcome(doc: string, ignored = NOBODY) {
	const { links, lost, unsure } = checkOrphans(doc, ignored);
	const linked = links.reduce(applyChanges, doc);
	return { doc: applyChanges(linked, removeComments(linked, lost)), linked, lost: lost.length, unsure: unsure.length };
}

describe("comments without their text (RF-21)", () => {
	const whole = comment(NOTE, "parte a gennaio");

	test("a note in order is left alone", () => {
		expect(checkOrphans(whole, NOBODY)).toEqual({ links: [], lost: [], unsure: [] });
	});

	test.each(["parte a gennaio", "Altra riga", "Il progetto parte a gennaio con noi.\n\n- [ ] Altra riga"])(
		"%j found once is linked exactly as before",
		(text) => {
			const doc = comment(NOTE, text);
			expect(outcome(withoutMarkers(doc))).toEqual({ doc, linked: doc, lost: 0, unsure: 0 });
		},
	);

	test("text moved elsewhere is linked, and the empty markers go", () => {
		const id = onlyId(whole);
		const moved = whole.replace("parte a gennaio", "").replace("Fine.", "Fine: parte a gennaio.");
		const result = outcome(moved);
		expect(passages(result.doc)).toEqual(["parte a gennaio"]);
		expect(result.doc.split(`<!--c:${id}-->`)).toHaveLength(2);
		expect(result.doc).toContain("Il progetto  con noi.");
	});

	test("one marker left is enough to break the link, and to repair it", () => {
		expect(outcome(whole.replace(/<!--\/c:\w+-->/, "")).doc).toBe(whole);
		expect(outcome(whole.replace(/<!--c:\w+-->/, "")).doc).toBe(whole);
	});

	test("text not found takes the comment away and nothing else", () => {
		const result = outcome(withoutMarkers(whole).replace("parte a gennaio con", "slitta con"));
		expect(result).toMatchObject({ doc: NOTE.replace("parte a gennaio", "slitta"), lost: 1, unsure: 0 });
	});

	const orphan = withoutMarkers(whole);
	test.each([
		["found twice", orphan.replace("Fine.", "Fine, parte a gennaio.")],
		["no copy of the text", orphan.replace(/ quote:"[^"]*"/, "").replace("parte a gennaio", "")],
		["other capitals", orphan.replace("parte a gennaio con", "Parte a Gennaio con")],
		["other formatting", orphan.replace("parte a gennaio con", "parte a **gennaio** con")],
		["only as part of a word", orphan.replace("gennaio con", "gennaione con")],
		["only in code", `${orphan.replace("parte a gennaio con", "x")}\n\`\`\`\nparte a gennaio\n\`\`\`\n`],
		["already commented", comment(orphan, "progetto parte a gennaio")],
	])("%s: nothing changes", (_name, doc) => {
		expect(outcome(doc)).toEqual({ doc, linked: doc, lost: 0, unsure: 1 });
	});

	test("the same words in a conversation are not the text", () => {
		const doc = withoutMarkers(whole).replace("parte a gennaio con", "slitta con").replace("Quale settimana?", "parte a gennaio");
		expect(outcome(doc).lost).toBe(1);
	});

	test("comments on lines of code are not orphans", () => {
		const doc = 'Testo\n<!--co:ab1 by:me status:open quote:"x" line:1-2\nme: ciao\n-->\n';
		expect(outcome(doc)).toEqual({ doc, linked: doc, lost: 0, unsure: 0 });
	});

	test("a comment already decided is not touched again", () => {
		const doc = withoutMarkers(whole).replace("parte a gennaio con", "slitta con");
		expect(outcome(doc, new Set([onlyId(doc)])).doc).toBe(doc);
	});

	test("too many orphans are never deleted in bulk", () => {
		const doc = Array.from({ length: 26 }, (_, id) => `<!--co:z${id} quote:"via"\nme: x\n-->\n`).join("");
		expect(outcome(doc)).toEqual({ doc, linked: doc, lost: 0, unsure: 26 });
	});

	test("many orphans are handled together", () => {
		const both = comment(comment(NOTE, "progetto"), "Altra riga");
		const doc = withoutMarkers(both).replace("- [ ] Altra riga\n", "- [ ] Nuova\n");
		const result = outcome(doc);
		expect(passages(result.doc)).toEqual(["progetto"]);
		expect(result.lost).toBe(1);
	});
});

describe("the copy of the text", () => {
	test("follows the text when it is rewritten", () => {
		const doc = comment(NOTE, "parte a gennaio").replace("parte a gennaio<", "slitta a \"marzo\"<");
		const id = onlyId(doc);
		const next = applyChanges(doc, refreshQuotes(doc, new Set([id])));
		expect(parseComments(next)[0]?.quote).toBe("slitta a 'marzo'");
		expect(next).toBe(doc.replace('quote:"parte a gennaio"', "quote:\"slitta a 'marzo'\""));
		expect(refreshQuotes(next, new Set([id]))).toEqual([]);
		expect(refreshQuotes(doc, NOBODY)).toEqual([]);
	});
});
