const ZERO_WIDTH_SPACE = "\u200b";

/** Entries take one line each, so their line breaks are written as `\n`. */
export function escapeText(text: string): string {
	return text.replace(/\\/g, "\\\\").replace(/\r/g, "\\r").replace(/\n/g, "\\n");
}

export function unescapeText(text: string): string {
	const characters: Record<string, string> = { n: "\n", r: "\r", "\\": "\\" };
	return text.replace(/\\(.)/g, (sequence, code: string) => characters[code] ?? sequence);
}

/** A literal `-->` would close the hidden block and show the thread in the note. */
export function breakTerminator(text: string): string {
	return text.replace(/-->/g, `--${ZERO_WIDTH_SPACE}>`);
}
