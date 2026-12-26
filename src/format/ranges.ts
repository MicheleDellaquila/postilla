import type { TextRange } from "./types";

export function contains(range: TextRange, position: number): boolean {
	return position >= range.from && position < range.to;
}

export function overlaps(a: TextRange, b: TextRange): boolean {
	return a.from < b.to && b.from < a.to;
}

export function matchRanges(doc: string, pattern: RegExp): TextRange[] {
	return [...doc.matchAll(pattern)].map((match) => ({
		from: match.index,
		to: match.index + match[0].length,
	}));
}
