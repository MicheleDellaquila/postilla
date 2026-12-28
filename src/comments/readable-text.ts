import { MARKER_GUARD } from "../format/leading-markup";
import { findPieces } from "../format/parse";
import type { TextRange } from "../format/types";

/** A note as the quotes copy it: no hidden markup, one space for any blank. */
export interface ReadableText {
	text: string;
	/** Where each character is in the note. */
	positions: number[];
}

export function readableText(doc: string): ReadableText {
	const positions: number[] = [];
	let text = "";
	for (const { from, to } of visibleRanges(doc)) {
		for (let position = from; position < to; position++) {
			const character = readableCharacter(doc.charAt(position));
			if (character === "" || (character === " " && text.endsWith(" "))) continue;
			text += character;
			positions.push(position);
		}
	}
	return { text, positions };
}

function visibleRanges(doc: string): TextRange[] {
	const pieces = findPieces(doc);
	const starts = [0, ...pieces.map(({ to }) => to)];
	return starts.map((from, index) => ({ from, to: pieces[index]?.from ?? doc.length }));
}

function readableCharacter(character: string): string {
	if (character === MARKER_GUARD) return "";
	if (character === '"') return "'";
	return /\s/.test(character) ? " " : character;
}
