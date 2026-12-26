import { findPieces } from "../format/parse";
import type { TextRange } from "../format/types";
import { applyChanges } from "./changes";

/** `soft` surrounds a highlighted word, which keeps its own background. */
export type Tone = "full" | "soft";

export interface TonedRange extends TextRange {
	tone: Tone;
}

/**
 * The parts of a passage to colour, given the highlights that touch it in
 * document order. None when the passage is highlighted from end to end.
 */
export function passageTones(
	doc: string,
	passage: TextRange,
	highlights: TextRange[],
): TonedRange[] {
	if (highlights.length === 0) return [{ ...passage, tone: "full" }];
	return subtract(passage, highlights)
		.filter((range) => hasVisibleText(doc.slice(range.from, range.to)))
		.map((range) => ({ ...range, tone: "soft" }));
}

function subtract(range: TextRange, holes: TextRange[]): TextRange[] {
	const starts = [range.from, ...holes.map((hole) => hole.to)];
	const ends = [...holes.map((hole) => hole.from), range.to];
	return starts
		.map((from, index) => ({ from, to: ends[index] ?? range.to }))
		.filter(({ from, to }) => from < to);
}

function hasVisibleText(text: string): boolean {
	const markup = findPieces(text).map(({ from, to }) => ({ from, to, insert: "" }));
	return applyChanges(text, markup).trim() !== "";
}
