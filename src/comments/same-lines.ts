import { textOffset } from "../format/leading-markup";
import { linesOf, type Line } from "../format/lines";
import type { TextRange } from "../format/types";

/** Where the text of the same line is, in the original and in its copy. */
export interface LinePair {
	original: TextRange;
	copy: TextRange;
}

const NO_LINES: LinePair = { original: { from: 0, to: 0 }, copy: { from: 0, to: 0 } };

/**
 * Obsidian adapts pasted lines to the list they land in, so the bullet, the task
 * box and the indentation can change. None when the text itself is different.
 */
export function pairLines(original: string, copy: string): LinePair[] {
	const originals = textsOf(original);
	const copies = textsOf(copy);
	const pairs = originals.flatMap((line, index) =>
		copies.slice(index, index + 1).filter(({ text }) => text === line.text).map((same) => ({ original: line, copy: same })),
	);
	return pairs.length === originals.length && pairs.length === copies.length ? pairs : [];
}

function textsOf(text: string): Line[] {
	return linesOf(text).flatMap((line) => {
		const offset = textOffset(line.text);
		const content = line.text.slice(offset).trimEnd();
		const from = line.from + offset;
		return content === "" ? [] : [{ text: content, from, to: from + content.length }];
	});
}

export function positionInCopy(pairs: LinePair[], position: number): number {
	const [first = NO_LINES] = pairs;
	const [{ original, copy } = first] = pairs.filter((pair) => pair.original.from <= position).slice(-1);
	return copy.from + Math.min(Math.max(position - original.from, 0), copy.to - copy.from);
}
