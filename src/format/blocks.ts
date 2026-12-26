import { linesOf, type Line } from "./lines";
import { matchRanges } from "./ranges";
import type { TextRange } from "./types";

type BlockKind = "code" | "math" | "hidden";

/** Lines that belong together even when some of them are blank. */
export interface Block extends TextRange {
	kind: BlockKind;
	closed: boolean;
}

interface Opening {
	kind: BlockKind;
	closes: (line: string) => boolean;
}

interface BlockEnd {
	/** Index of the first line after the block. */
	next: number;
	closed: boolean;
}

const INLINE_CODE = /`+[^`\n]*`+/g;
const FENCE = /^((?:[ \t]*(?:>|[-+*]|\d{1,9}[.)])[ \t]*)*)[ \t]*(`{3,}|~{3,})/;
const QUOTE = /^[ \t]*>/;
const QUOTE_MARKS = /^[ \t>]*/;

/** Where comment markers are plain text: fenced blocks and inline code. */
export function codeRanges(doc: string): TextRange[] {
	const fences = multilineBlocks(doc).filter((block) => block.kind === "code");
	return [...fences, ...matchRanges(doc, INLINE_CODE)];
}

export function multilineBlocks(doc: string): Block[] {
	const lines = linesOf(doc);
	const blocks: Block[] = [];
	let index = 0;
	while (index < lines.length) {
		const block = blockAt(lines, index);
		blocks.push(...block.found);
		index = block.next;
	}
	return blocks;
}

function blockAt(lines: Line[], start: number): { found: Block[]; next: number } {
	const opening = openingOf(lines[start]?.text ?? "");
	const [first] = opening;
	const from = lines[start]?.from ?? 0;
	if (!first) return { found: [], next: start + 1 };
	const end = findEnd(lines, start, first);
	// Math or a hidden comment left open is a typo: the rest of the note stays text.
	if (!end.closed && first.kind !== "code") return { found: [], next: start + 1 };
	const to = lines[end.next - 1]?.to ?? from;
	return { found: [{ kind: first.kind, closed: end.closed, from, to }], next: end.next };
}

function openingOf(line: string): Opening[] {
	const fence = FENCE.exec(line);
	if (fence) return [fenceOpening(fence[1] ?? "", fence[2] ?? "")];
	const text = line.replace(QUOTE_MARKS, "");
	if (opensWithoutClosing(text, "$$", "$$")) {
		return [{ kind: "math", closes: (next) => next.includes("$$") }];
	}
	if (opensWithoutClosing(text, "%%", "%%")) {
		return [{ kind: "hidden", closes: (next) => next.includes("%%") }];
	}
	if (opensWithoutClosing(text, "<!--", "-->")) {
		return [{ kind: "hidden", closes: (next) => next.includes("-->") }];
	}
	return [];
}

function fenceOpening(prefix: string, ticks: string): Opening {
	const closing = new RegExp(`^${ticks.charAt(0)}{${ticks.length},}[ \\t\\r]*$`);
	const quoted = prefix.includes(">");
	return {
		kind: "code",
		// A quote that ends also ends the code inside it.
		closes: (line) =>
			closing.test(line.replace(QUOTE_MARKS, "")) || (quoted && !QUOTE.test(line)),
	};
}

function opensWithoutClosing(text: string, open: string, close: string): boolean {
	return text.startsWith(open) && !text.includes(close, open.length);
}

function findEnd(lines: Line[], start: number, opening: Opening): BlockEnd {
	const offset = lines.slice(start + 1).findIndex((line) => opening.closes(line.text));
	if (offset < 0) return { next: lines.length, closed: false };
	return { next: start + offset + 2, closed: true };
}
