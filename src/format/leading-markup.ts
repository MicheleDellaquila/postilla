import { lineAt } from "./lines";

/**
 * Invisible character placed before a marker that would start its line: without
 * it Markdown reads the whole line as raw HTML and shows it unformatted.
 */
export const MARKER_GUARD = "\u200b";

const CONTAINER =
	/^(?:[ \t]*>[ \t]?|[ \t]*(?:[-+*]|\d{1,9}[.)])(?:[ \t]+(?:\[[^\]\n]\](?:[ \t]+|$))?|$))/;
const HEADING = /^[ \t]*#{1,6}(?:[ \t]+|$)/;
const LABEL = /^(?:\[![^\]\n]*\][-+]?|\[\^[^\]\n]+\]:)(?:[ \t]+|$)/;
const INDENT = /^[ \t]*/;
/** A rule or an underline: it has no text, and a marker on it would break it. */
const STRUCTURAL = /^[ \t>]*(?:[-*_=][ \t]*)+$/;

export function isStructuralLine(line: string): boolean {
	return STRUCTURAL.test(line);
}

/** Where the text of a line starts, past quotes, bullets, task boxes and `#`s. */
export function textOffset(line: string): number {
	const containers = containersLength(line);
	const rest = line.slice(containers);
	const heading = lengthOf(HEADING, rest);
	if (heading > 0) return containers + heading;
	const label = lengthOf(LABEL, rest);
	return containers + label + lengthOf(INDENT, rest.slice(label));
}

/** Quotes and lists nest in any order, so they are peeled off one at a time. */
export function containersLength(line: string): number {
	let length = 0;
	let next = lengthOf(CONTAINER, line);
	while (next > 0) {
		length += next;
		next = lengthOf(CONTAINER, line.slice(length));
	}
	return length;
}

function lengthOf(pattern: RegExp, text: string): number {
	return pattern.exec(text)?.[0].length ?? 0;
}

/** The guard to write before an opening marker at `position`, if it needs one. */
export function guardAt(doc: string, position: number): string {
	// Deleting a comment takes one guard with it: one already there is the user's.
	if (doc.charAt(position - 1) === MARKER_GUARD) return MARKER_GUARD;
	return startsLineText(doc, position) && !isHeadingAt(doc, position) ? MARKER_GUARD : "";
}

export function startsLineText(doc: string, position: number): boolean {
	const line = lineAt(doc, position);
	return position === line.from + textOffset(line.text);
}

/** Heading text is always formatted, so a marker can start it. */
function isHeadingAt(doc: string, position: number): boolean {
	const { text } = lineAt(doc, position);
	return HEADING.test(text.slice(containersLength(text)));
}
