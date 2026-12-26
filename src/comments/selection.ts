import { isStructuralLine, MARKER_GUARD, textOffset } from "../format/leading-markup";
import { lineAt } from "../format/lines";
import { findPieces, parseComments, passageOf } from "../format/parse";
import { contains, matchRanges, overlaps } from "../format/ranges";
import type { TextRange } from "../format/types";
import { CommentError } from "./errors";
import { excludedZones } from "./excluded-zones";

/** Inline code, wikilinks, formulas, addresses, hidden comments and escapes. */
const UNBREAKABLE =
	/`+[^`\n]*`+|\[\[[^\]\n]*\]\]|\$(?=\S)[^$\n]*\$(?!\d)|https?:\/\/[^\s<>)\]]+|<!--[\s\S]*?-->|<\/?[A-Za-z][^<>\n]*>|\\[^\w\s]/g;
const LINK = /\[[^\]\n]*\]\([^)\n]*\)/g;
const BLOCK_ID = /[ \t]+\^[A-Za-z0-9-]+[ \t]*$/;

/** The exact stretch of text to comment on, or an error that says why not. */
export function commentableRange(doc: string, selection: TextRange): TextRange {
	const range = trimToText(doc, widenToWholeTokens(doc, trimToText(doc, selection)));
	if (range.from >= range.to) throw new CommentError("Seleziona il testo da commentare");
	rejectExcludedZones(doc, range);
	rejectCommentedText(doc, range);
	return range;
}

/** Moves both ends onto real text, off markers, blank space and block markup. */
function trimToText(doc: string, selection: TextRange): TextRange {
	const pieces = findPieces(doc);
	const from = settle(selection.from, (position) =>
		position < selection.to ? nextStart(doc, pieces, position) : position,
	);
	const to = settle(selection.to, (position) =>
		position > from ? previousEnd(doc, pieces, position) : position,
	);
	return { from, to };
}

/** Repeats a move until it has nothing left to do. */
function settle(position: number, move: (position: number) => number): number {
	let current = position;
	let next = move(current);
	while (next !== current) {
		current = next;
		next = move(current);
	}
	return current;
}

function nextStart(doc: string, pieces: TextRange[], position: number): number {
	const piece = pieces.find((range) => contains(range, position));
	if (piece) return piece.to;
	if (isInvisible(doc.charAt(position))) return position + 1;
	const line = lineAt(doc, position);
	if (isStructuralLine(line.text)) return line.to;
	return Math.max(position, line.from + textOffset(line.text));
}

function previousEnd(doc: string, pieces: TextRange[], position: number): number {
	const piece = pieces.find((range) => contains(range, position - 1));
	if (piece) return piece.from;
	if (isInvisible(doc.charAt(position - 1))) return position - 1;
	const line = lineAt(doc, position);
	if (isStructuralLine(line.text)) return line.from;
	if (position <= line.from + textOffset(line.text)) return line.from;
	return Math.min(position, line.to - blockIdLength(line.text));
}

function isInvisible(character: string): boolean {
	return character === MARKER_GUARD || /\s/.test(character);
}

/** Obsidian reads a block id only at the very end of its line. */
function blockIdLength(line: string): number {
	return BLOCK_ID.exec(line)?.[0].length ?? 0;
}

/** A marker in the middle of a token would show up or break it. */
function widenToWholeTokens(doc: string, range: TextRange): TextRange {
	const tokens = [...matchRanges(doc, UNBREAKABLE), ...linksCutByAddress(doc, range)];
	const cutBy = (position: number) =>
		tokens.find((token) => position > token.from && position < token.to);
	return {
		from: settle(range.from, (position) => cutBy(position)?.from ?? position),
		to: settle(range.to, (position) => cutBy(position)?.to ?? position),
	};
}

/** A marker is fine inside the text of a link, not inside its address. */
function linksCutByAddress(doc: string, range: TextRange): TextRange[] {
	return matchRanges(doc, LINK).filter((link) => {
		const address = { from: doc.indexOf("](", link.from), to: link.to };
		return [range.from, range.to].some((end) => contains(address, end) && end > address.from);
	});
}

function rejectExcludedZones(doc: string, range: TextRange): void {
	const zone = excludedZones(doc).find((candidate) => overlaps(candidate, range));
	if (zone) throw new CommentError(`Non puoi aggiungere commenti ${zone.label}`);
}

function rejectCommentedText(doc: string, range: TextRange): void {
	const commented = parseComments(doc).some((comment) => overlaps(passageOf(comment), range));
	if (commented) throw new CommentError("Questo testo ha già un commento");
}
