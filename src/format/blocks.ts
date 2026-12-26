import { containersLength } from "./leading-markup";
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

interface Pair {
	kind: BlockKind;
	open: string;
	close: string;
}

interface PairInNote extends Pair {
	/** Where the last closing mark of the note is. */
	lastClose: number;
}

const PAIRS: Pair[] = [
	{ kind: "math", open: "$$", close: "$$" },
	{ kind: "hidden", open: "%%", close: "%%" },
	{ kind: "hidden", open: "<!--", close: "-->" },
];
const EMPTY_LINE: Line = { text: "", from: 0, to: 0 };
const INLINE_CODE = /`+[^`\n]*`+/g;
const FENCE = /^[ \t]*(`{3,}|~{3,})/;
const QUOTE = /^[ \t]*>/;
const QUOTE_MARKS = /^[ \t>]*/;

/** Where comment markers are plain text: fenced blocks and inline code. */
export function codeRanges(doc: string): TextRange[] {
	const fences = multilineBlocks(doc).filter((block) => block.kind === "code");
	return [...fences, ...matchRanges(doc, INLINE_CODE)];
}

export function multilineBlocks(doc: string): Block[] {
	const lines = linesOf(doc);
	const pairs = PAIRS.map((pair) => ({ ...pair, lastClose: doc.lastIndexOf(pair.close) }));
	const blocks: Block[] = [];
	let index = 0;
	while (index < lines.length) {
		const [opening] = openingOf(lines[index] ?? EMPTY_LINE, pairs);
		const end = opening ? findEnd(lines, index, opening) : { next: index + 1, closed: true };
		if (opening) blocks.push(toBlock(lines, index, { ...opening, ...end }));
		index = end.next;
	}
	return blocks;
}

function openingOf(line: Line, pairs: PairInNote[]): Opening[] {
	// Quotes and bullets are peeled off first: one pattern for all of them would
	// take exponential time on a line such as `- - - - - - -`.
	const prefix = line.text.slice(0, containersLength(line.text));
	const ticks = FENCE.exec(line.text.slice(prefix.length))?.[1];
	if (ticks) return [fenceOpening(prefix, ticks)];
	const text = line.text.replace(QUOTE_MARKS, "");
	return pairs
		.filter(({ open, close }) => text.startsWith(open) && !text.includes(close, open.length))
		// Left open it is a typo: the rest of the note stays text.
		.filter(({ lastClose }) => lastClose > line.to)
		.map(({ kind, close }) => ({ kind, closes: (next) => next.includes(close) }));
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

function findEnd(lines: Line[], start: number, opening: Opening): BlockEnd {
	const offset = lines.slice(start + 1).findIndex((line) => opening.closes(line.text));
	if (offset < 0) return { next: lines.length, closed: false };
	return { next: start + offset + 2, closed: true };
}

function toBlock(lines: Line[], start: number, block: Opening & BlockEnd): Block {
	const first = lines[start] ?? EMPTY_LINE;
	const last = lines[block.next - 1] ?? first;
	return { kind: block.kind, closed: block.closed, from: first.from, to: last.to };
}
