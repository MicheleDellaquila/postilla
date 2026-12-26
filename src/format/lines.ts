import type { TextRange } from "./types";

export interface Line extends TextRange {
	text: string;
}

export function linesOf(doc: string): Line[] {
	let from = 0;
	return doc.split("\n").map((text) => {
		const line = { text, from, to: from + text.length };
		from = line.to + 1;
		return line;
	});
}

export function lineAt(doc: string, position: number): Line {
	const from = position === 0 ? 0 : doc.lastIndexOf("\n", position - 1) + 1;
	const newline = doc.indexOf("\n", position);
	const to = newline < 0 ? doc.length : newline;
	return { text: doc.slice(from, to), from, to };
}
