import { applyChanges, type Change } from "../src/comments/changes";
import { addComment } from "../src/comments/edits";
import { parseComments, passageOf } from "../src/format/parse";

export const MESSAGE = { text: "Quale settimana?", createdAt: "2026-12-23T10:00:00.000Z" };

export function rangeOf(doc: string, text: string) {
	const from = doc.indexOf(text);
	if (from < 0) throw new Error(`"${text}" non è nella nota`);
	return { from, to: from + text.length };
}

export function comment(doc: string, text: string): string {
	return applyChanges(doc, addComment(doc, rangeOf(doc, text), MESSAGE));
}

export function run(doc: string, operation: (doc: string) => Change[]): string {
	return applyChanges(doc, operation(doc));
}

export function passages(doc: string): string[] {
	return parseComments(doc).map((item) => {
		const { from, to } = passageOf(item);
		return doc.slice(from, to);
	});
}

export function onlyId(doc: string): string {
	const [first, ...others] = parseComments(doc);
	if (!first || others.length > 0) throw new Error("Serve esattamente un commento");
	return first.id;
}
