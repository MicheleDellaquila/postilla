import type { TextRange } from "../format/types";

/** An edit in the coordinates of the original note, as CodeMirror expects it. */
export interface Change extends TextRange {
	insert: string;
}

export function applyChanges(doc: string, changes: Change[]): string {
	let result = "";
	let position = 0;
	for (const change of changes) {
		result += doc.slice(position, change.from) + change.insert;
		position = change.to;
	}
	return result + doc.slice(position);
}

/** Where a position ends up after the changes, past the text inserted right there. */
export function positionAfter(changes: Change[], position: number): number {
	return changes
		.filter((change) => change.from <= position)
		.reduce(
			(moved, { from, to, insert }) => moved + insert.length - (Math.min(to, position) - from),
			position,
		);
}

/** Replaces a stretch of the note touching only the characters that differ. */
export function replaceRange(doc: string, range: TextRange, next: string): Change[] {
	const current = doc.slice(range.from, range.to);
	if (current === next) return [];
	const start = commonPrefix(current, next);
	const end = commonSuffix(current.slice(start), next.slice(start));
	return [
		{
			from: range.from + start,
			to: range.to - end,
			insert: next.slice(start, next.length - end),
		},
	];
}

function commonPrefix(a: string, b: string): number {
	const limit = Math.min(a.length, b.length);
	let length = 0;
	while (length < limit && a[length] === b[length]) length++;
	return length;
}

function commonSuffix(a: string, b: string): number {
	const limit = Math.min(a.length, b.length);
	let length = 0;
	while (length < limit && a[a.length - 1 - length] === b[b.length - 1 - length]) length++;
	return length;
}
