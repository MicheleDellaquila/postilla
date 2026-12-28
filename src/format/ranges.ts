import type { TextRange } from "./types";

export function contains(range: TextRange, position: number): boolean {
	return position >= range.from && position < range.to;
}

export function overlaps(a: TextRange, b: TextRange): boolean {
	return a.from < b.to && b.from < a.to;
}

export function byPosition(a: TextRange, b: TextRange): number {
	return a.from - b.from;
}

/** What is left of a range: nothing, one part or the two sides of what was removed. */
export function subtract(range: TextRange, removed: TextRange[]): TextRange[] {
	return removed
		.reduce<TextRange[]>((parts, hole) => parts.flatMap((part) => sidesOf(part, hole)), [range])
		.filter(({ from, to }) => from < to);
}

function sidesOf(range: TextRange, hole: TextRange): TextRange[] {
	if (!overlaps(range, hole)) return [range];
	return [
		{ from: range.from, to: Math.max(range.from, hole.from) },
		{ from: Math.min(range.to, hole.to), to: range.to },
	];
}

export function matchRanges(doc: string, pattern: RegExp): TextRange[] {
	return [...doc.matchAll(pattern)].map((match) => ({
		from: match.index,
		to: match.index + match[0].length,
	}));
}
