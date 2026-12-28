import { findClusterBreak } from "@codemirror/state";
import { passageOf } from "../format/parse";
import { byPosition, subtract } from "../format/ranges";
import type { ParsedComment, TextRange } from "../format/types";
import type { Change } from "./changes";
import { bodiesBelowText, hiddenRanges } from "./hidden-ranges";

/** What the user is about to do to a note with comments. */
export interface UserEdit {
	doc: string;
	comments: ParsedComment[];
	changes: Change[];
	/** Where the cursors are before the edit: they tell its direction. */
	cursors: number[];
}

/** Stretches of the note that the user cannot see. */
interface Hidden {
	/** Markers and conversations. */
	all: TextRange[];
	/** Only the conversations below the text. */
	bodies: TextRange[];
}

/**
 * The same edit, limited to the text the user can see. Markers and conversations
 * stay whole, wherever the edit starts and ends.
 */
export function protectHidden(edit: UserEdit): Change[] {
	const { doc, comments } = edit;
	const hidden = { all: hiddenRanges(doc, comments), bodies: bodiesBelowText(doc, comments) };
	return skipHiddenLines(edit)
		.flatMap((change) => protectChange(edit, hidden, change))
		.sort(byPosition);
}

/** Commands on many lines, such as lists and quotes, also write in the hidden ones. */
export function skipHiddenLines({ doc, comments, changes }: UserEdit): Change[] {
	const isTyping = changes.length === 1 && changes.every(({ from, to }) => from === to);
	if (isTyping) return changes;
	const bodies = bodiesBelowText(doc, comments);
	return changes.filter(
		({ from, to }) => !bodies.some((body) => from > body.from && to < body.to),
	);
}

function protectChange(edit: UserEdit, hidden: Hidden, change: Change): Change[] {
	if (carriesMarkup(edit.doc, hidden, change)) return [change];
	const range = { from: change.from, to: visibleEnd(edit.doc, hidden, change.to) };
	const texts = subtract(range, hidden.all);
	const isInsertion = change.insert !== "" || range.from === range.to;
	if (texts.length === 0 && !isInsertion) return [nextCharacter(edit, hidden, range)].map(deletion);
	const at = insertionPoint(edit.comments, hidden, { range, texts });
	const insertion = { from: at, to: at, insert: change.insert };
	return [...(change.insert === "" ? [] : [insertion]), ...texts.map(deletion)];
}

/** The command already writes back the markup it replaces, for example inside a link. */
function carriesMarkup(doc: string, { all }: Hidden, { from, to, insert }: Change): boolean {
	return subtractedWhole(all, { from, to }).some((piece) =>
		insert.includes(doc.slice(piece.from, piece.to)),
	);
}

function subtractedWhole(pieces: TextRange[], { from, to }: TextRange): TextRange[] {
	return pieces.filter((piece) => piece.from >= from && piece.to <= to);
}

/** The line break before a conversation is hidden: the user sees the one after it. */
function visibleEnd(doc: string, { bodies }: Hidden, end: number): number {
	const body = bodies.find(({ from }) => end === from + 1);
	return body ? Math.min(skipForward(bodies, body.to) + 1, doc.length) : end;
}

function deletion({ from, to }: TextRange): Change {
	return { from, to, insert: "" };
}

/** Deleting only markup would look like nothing happened, so it goes on to the text. */
function nextCharacter({ doc, cursors }: UserEdit, { all }: Hidden, range: TextRange): TextRange {
	if (cursors.includes(range.to)) {
		const to = skipBackward(all, range.from);
		return { from: findClusterBreak(doc, to, false), to };
	}
	const from = skipForward(all, range.to);
	return { from, to: findClusterBreak(doc, from) };
}

function skipForward(hidden: TextRange[], position: number): number {
	return hidden.reduce((at, piece) => (piece.from <= at && piece.to > at ? piece.to : at), position);
}

function skipBackward(hidden: TextRange[], position: number): number {
	return hidden.reduceRight(
		(at, piece) => (piece.from < at && piece.to >= at ? piece.from : at),
		position,
	);
}

interface Replaced {
	range: TextRange;
	/** The visible parts of the range. */
	texts: TextRange[];
}

/**
 * New text that replaces only commented text takes its place in the comment.
 * Otherwise it stays out, and never lands after a conversation, on its last line.
 */
function insertionPoint(comments: ParsedComment[], hidden: Hidden, replaced: Replaced): number {
	const { range, texts } = replaced;
	const passages = comments.map(passageOf);
	const [first] = texts;
	const isRewriting = passages.some((passage) => subtract(range, [...hidden.all, passage]).length === 0);
	if (first && isRewriting) return first.from;
	const cut = passages.find(({ from, to }) => range.from >= from && range.from < to && range.to > to);
	return skipBackward(hidden.bodies, cut ? markerEnd(hidden, cut.to) : range.from);
}

function markerEnd({ all }: Hidden, position: number): number {
	return all.find((piece) => piece.from === position)?.to ?? position;
}
