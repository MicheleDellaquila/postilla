import type { TextRange } from "../format/types";
import type { ReadableText } from "./readable-text";

/** Every place in the note where the text is, as ranges of the note. */
export function placesOf(note: ReadableText, quote: string): TextRange[] {
	return startsOf(note.text, quote).map((start) => {
		const last = note.positions[start + quote.length - 1] ?? 0;
		return { from: note.positions[start] ?? 0, to: last + 1 };
	});
}

function startsOf(text: string, quote: string): number[] {
	const starts: number[] = [];
	let start = text.indexOf(quote);
	while (start >= 0) {
		starts.push(start);
		start = text.indexOf(quote, start + 1);
	}
	return starts;
}

/** False for "sei" in "seimila": the same letters, but another word. */
export function hasWholeWords(note: ReadableText, quote: string): boolean {
	return startsOf(note.text, quote).every((start) => {
		const end = start + quote.length;
		return !isInsideWord(note.text, start) && !isInsideWord(note.text, end);
	});
}

function isInsideWord(text: string, position: number): boolean {
	return [text.charAt(position - 1), text.charAt(position)].every((side) => /[\p{L}\p{N}]/u.test(side));
}

/** The text may still be there with other punctuation, capitals or formatting. */
export function hasSameLetters(note: ReadableText, quote: string): boolean {
	return lettersOf(note.text).includes(lettersOf(quote));
}

function lettersOf(text: string): string {
	return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}
