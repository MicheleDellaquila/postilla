import { describe, expect, test } from "bun:test";
import { serializeBody } from "../src/format/body";
import { createId } from "../src/format/ids";
import { parseComments, passageOf } from "../src/format/parse";
import type { CommentData } from "../src/format/types";

const demo = await Bun.file(new URL("fixtures/document-comments-demo.md", import.meta.url)).text();

function wrap(body: string): string {
	return `<!--c:t1-->testo<!--/c:t1-->\n${body}`;
}

function rewrite(doc: string): string {
	return parseComments(doc).reduce((text, item) => {
		const [body] = item.bodies;
		if (!body) return text;
		return text.replace(doc.slice(body.from, body.to), () => serializeBody(item.id, item));
	}, doc);
}

describe("compatibility with Document Comments (G6)", () => {
	test("rewrites its demo note byte for byte", () => {
		expect(parseComments(demo).map((item) => item.id)).toEqual(["k3f9", "a7b2", "zz1q"]);
		expect(rewrite(demo)).toBe(demo);
	});

	test.each([
		["replies and reactions", 'by:kyle at:T status:open quote:"testo"\nkyle: Sì?\nsam (T2): No.\n+👍 Doe\\, Jane, sam\n+@1 👀 kyle\n'],
		["code comment", 'by:me at:T status:open quote:"a\\n\\qb\\q" line:1-2\nme (T): Perché?\n'],
		["unknown attributes", 'by:me at:T status:resolved quote:"x" color:"due parole"\nme (T): ok\n'],
		["highlight without messages", 'by:me at:T status:open quote:"testo"\n'],
		["message without author", "status:open\nsolo testo\n"],
	])("keeps %s", (_label, inside) => {
		const doc = wrap(`<!--co:t1 ${inside}-->`);
		expect(rewrite(doc)).toBe(doc);
	});

	test("reads continuation lines and Windows line endings", () => {
		const doc = wrap("<!--co:t1 status:open\nme: uno\nriga due\n-->").replace(/\n/g, "\r\n");
		expect(parseComments(doc)[0]?.thread[0]?.text).toBe("uno\nriga due");
	});
});

describe("text of a message", () => {
	test.each([
		"riga uno\nnota: riga due",
		"va bene\n+1 anche per me",
		"uno\n\ndue",
		"percorso C:\\nuovo e \\\\n",
		"(tra parentesi): e due punti",
		"  spazi  ",
		"```\ncodice\n```",
	])("survives saving: %j", (text) => {
		const data: CommentData = {
			author: "me", createdAt: "T", status: "open", quote: "testo", otherAttributes: [],
			thread: [{ author: "me", timestamp: "T", text }], reactions: [],
		};
		expect(parseComments(wrap(serializeBody("t1", data)))[0]?.thread).toEqual(data.thread);
	});

	test("cannot close the hidden block", () => {
		const data: CommentData = {
			author: "me", createdAt: "T", status: "open", quote: "", otherAttributes: [],
			thread: [{ author: "me", timestamp: "T", text: "A --> B <!--c:zz-->" }], reactions: [],
		};
		const doc = wrap(serializeBody("t1", data));
		expect(doc.match(/-->/g)).toHaveLength(3);
		expect(parseComments(doc)).toHaveLength(1);
	});
});

describe("markers written in code", () => {
	test("are not comments", () => {
		const example = "<!--c:ex1-->x<!--/c:ex1-->\n<!--co:ex1 status:open\nme: no\n-->";
		expect(parseComments(`\`\`\`md\n${example}\n\`\`\``)).toEqual([]);
		expect(parseComments(`> ~~~\n${example.replace(/^/gm, "> ")}\n> ~~~`)).toEqual([]);
		expect(parseComments(`\`\`\`\`\n\`\`\`\n${example}\n\`\`\`\``)).toEqual([]);
	});

	test("do not swallow a real comment after them", () => {
		const doc = `Scrivi \`<!--co:ex1\` così.\n\n${wrap("<!--co:t1 status:open\nme: vero\n-->")}`;
		expect(parseComments(doc).map((item) => item.id)).toEqual(["t1"]);
	});
});

test("a broken link has an empty passage", () => {
	const [orphan] = parseComments("Testo\n<!--co:o1 status:open\nme: solo\n-->");
	expect(orphan && passageOf(orphan)).toEqual({ from: 0, to: 0 });
});

test("ids have five characters and avoid the ones in the note", () => {
	const ids = new Set(Array.from({ length: 200 }, () => createId(demo)));
	for (const id of ids) expect(id).toMatch(/^[a-z0-9]{5}$/);
});
