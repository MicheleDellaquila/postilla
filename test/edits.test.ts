import { describe, expect, test } from "bun:test";
import { applyChanges } from "../src/comments/changes";
import {
	addComment, addReply, deleteComment, deleteEntry, editEntry, reopenComment, resolveComment,
} from "../src/comments/edits";
import { CommentError } from "../src/comments/errors";
import { MARKER_GUARD } from "../src/format/leading-markup";
import { parseComments } from "../src/format/parse";
import { comment, MESSAGE, onlyId, passages, rangeOf, run } from "./helpers";

const NOTE = "Il progetto parte a gennaio con la prima versione.\nAltra riga.\n\nFine.\n";

describe("addComment", () => {
	test("writes the format of the spec", () => {
		const doc = comment(NOTE, "parte a gennaio");
		const id = onlyId(doc);
		expect(doc).toBe(
			`Il progetto <!--c:${id}-->parte a gennaio<!--/c:${id}--> con la prima versione.\nAltra riga.\n` +
				`<!--co:${id} by:me at:${MESSAGE.createdAt} status:open quote:"parte a gennaio"\n` +
				`me (${MESSAGE.createdAt}): Quale settimana?\n-->\n\nFine.\n`,
		);
	});

	test("refuses an empty message (RF-7)", () => {
		const range = rangeOf(NOTE, "progetto");
		expect(() => addComment(NOTE, range, { ...MESSAGE, text: " \n " })).toThrow(CommentError);
	});

	test("guards a marker that starts a line, but not in a heading", () => {
		expect(comment("Ciao a tutti", "Ciao").startsWith(`${MARKER_GUARD}<!--c:`)).toBe(true);
		expect(comment("- Ciao", "Ciao").startsWith(`- ${MARKER_GUARD}<!--c:`)).toBe(true);
		expect(comment("# Ciao", "Ciao").startsWith("# <!--c:")).toBe(true);
	});

	test("keeps the conversation out of code and formulas that follow", () => {
		const fenced = comment("Testo\n```\na\n\nb\n```\n\nFine", "Testo");
		expect(fenced).toContain("b\n```\n<!--co:");
		const formula = comment("Testo\n$$\na\n\nb\n$$\n\nFine", "Testo");
		expect(formula).toContain("b\n$$\n<!--co:");
		expect(comment("Testo\n```\na\n\nb", "Testo")).toMatch(/-->\n```\na\n\nb$/);
	});

	test("does not copy hidden conversations into the quote", () => {
		const first = comment("uno due\n\ntre quattro", "uno");
		const range = { from: first.indexOf("due"), to: first.indexOf("tre") + 3 };
		const both = applyChanges(first, addComment(first, range, MESSAGE));
		expect(parseComments(both).map((item) => item.quote)).toEqual(["uno", "due tre"]);
	});
});

describe("conversation (RF-14)", () => {
	const id = "k3f9a";
	const doc =
		`Il <!--c:${id}-->testo<!--/c:${id}-->.\n<!--co:${id} by:kyle at:T status:open quote:"testo" color:red\n` +
		"kyle (T): uno\nsam: due\nkyle: tre\n+👍 sam\n+@1 👀 kyle\n+@2 🎉 sam\n-->\n";

	test("replies after the last message", () => {
		const next = run(doc, (note) => addReply(note, id, { text: "sì\nno", createdAt: "T9" }));
		expect(next).toBe(doc.replace("kyle: tre\n", "kyle: tre\nme (T9): sì\\nno\n"));
	});

	test("edits one message and nothing else", () => {
		const next = run(doc, (note) => editEntry(note, { id, index: 1 }, "nuovo"));
		expect(next).toBe(doc.replace("sam: due", "sam: nuovo"));
	});

	test("deletes a reply and moves the reactions of the next ones", () => {
		const next = run(doc, (note) => deleteEntry(note, { id, index: 1 }));
		expect(next).toBe(doc.replace("sam: due\n", "").replace("+@1 👀 kyle\n", "").replace("+@2 🎉", "+@1 🎉"));
	});

	test("deletes everything with the first message", () => {
		expect(run(doc, (note) => deleteEntry(note, { id, index: 0 }))).toBe("Il testo.\n");
	});

	test("resolves and reopens touching only the status", () => {
		const changes = resolveComment(doc, id);
		const resolved = applyChanges(doc, changes);
		expect(resolved).toBe(doc.replace("status:open", "status:resolved"));
		expect(changes[0] && changes[0].to - changes[0].from).toBeLessThanOrEqual("open".length);
		expect(run(resolved, (note) => reopenComment(note, id))).toBe(doc);
		expect(reopenComment(doc, id)).toEqual([]);
	});

	test("explains what is missing", () => {
		expect(() => resolveComment(doc, "none")).toThrow("non esiste più");
		expect(() => editEntry(doc, { id, index: 7 }, "x")).toThrow("messaggio non esiste più");
	});
});

describe("deleteComment (RF-17)", () => {
	test("removes the copies made by hand too", () => {
		const doc = "a <!--c:x1-->b<!--/c:x1--> <!--c:x1-->b<!--/c:x1-->\n<!--co:x1 status:open\nme: c\n-->\n";
		expect(run(doc, (note) => deleteComment(note, "x1"))).toBe("a b b\n");
	});

	test("leaves the neighbours alone", () => {
		const doc = comment(comment("uno due", "uno"), "due");
		const [first] = parseComments(doc);
		const next = run(doc, (note) => deleteComment(note, first?.id ?? ""));
		expect(passages(next)).toEqual(["due"]);
	});
});
