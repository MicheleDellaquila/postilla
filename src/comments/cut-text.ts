import { findPieces, parseComments, passageOf } from "../format/parse";
import { byPosition } from "../format/ranges";
import type { ParsedComment, TextRange } from "../format/types";
import { applyChanges, positionAfter, type Change } from "./changes";
import { CommentError } from "./errors";
import { bodyBelow, markersAround } from "./insertions";
import { removalOf } from "./removal";
import { pairLines, positionInCopy } from "./same-lines";
import { commentableRange } from "./selection";

/** Text cut from a note, as the user sees it, with the comments that left with it. */
export interface CutText {
	text: string;
	comments: CutComment[];
}

interface CutComment {
	id: string;
	/** Commented stretch of the cut text. */
	passage: TextRange;
	/** Conversation as it was written, so nothing in it is lost. */
	body: string;
}

export function cutText(doc: string, range: TextRange, comments: ParsedComment[]): CutText {
	const fragment = doc.slice(range.from, range.to);
	const markup = markupIn(fragment, idsIn(doc));
	const positionInText = (position: number) =>
		positionAfter(markup, Math.min(Math.max(position - range.from, 0), fragment.length));
	return {
		text: applyChanges(fragment, markup),
		comments: comments.map((comment) => {
			const { from, to } = passageOf(comment);
			const [body = { from: 0, to: 0 }] = comment.bodies;
			return {
				id: comment.id,
				passage: { from: positionInText(from), to: positionInText(to) },
				body: doc.slice(body.from, body.to),
			};
		}),
	};
}

/** Text for the clipboard: a copy never carries the comments of the note. */
export function textWithoutComments(fragment: string, ids: Set<string>): string {
	const text = applyChanges(fragment, markupIn(fragment, ids));
	// Whoever copies a marker by itself, in source mode, wants the marker.
	return text === "" ? fragment : text;
}

/**
 * The cut and copy of Obsidian's menu and toolbar take the hidden markup too.
 * Pasted back it would double a comment, or bring half of one into another note.
 */
export function textToPaste(text: string, noteIds: string[], cuts: CutText[]): string {
	const cutIds = cuts.flatMap(({ comments }) => comments.map(({ id }) => id));
	const partialIds = parseComments(text)
		.filter(({ opens, closes, bodies }) => [opens, closes, bodies].some(({ length }) => length === 0))
		.map(({ id }) => id);
	return textWithoutComments(text, new Set([...noteIds, ...cutIds, ...partialIds]));
}

function markupIn(fragment: string, ids: Set<string>): Change[] {
	return [...idsIn(fragment)]
		.filter((id) => ids.has(id))
		.flatMap((id) => removalOf(fragment, id))
		.sort(byPosition);
}

function idsIn(doc: string): Set<string> {
	return new Set(findPieces(doc).map((piece) => piece.id));
}

/** Text that has just been written in the note. */
export interface WrittenText {
	from: number;
	text: string;
}

/** Puts back the comments of a cut text, unless they are already in the note. */
export function restoreComments(doc: string, written: WrittenText, cut: CutText): Change[] {
	const present = idsIn(doc);
	const lines = pairLines(cut.text, written.text);
	if (lines.length === 0 || cut.comments.some(({ id }) => present.has(id))) return [];
	const positionInNote = (position: number) => written.from + positionInCopy(lines, position);
	const placed = cut.comments.flatMap(({ id, body, passage }) => {
		const moved = { from: positionInNote(passage.from), to: positionInNote(passage.to) };
		return commentableRanges(doc, moved).map((range) => ({ id, body, range }));
	});
	const markers = placed.flatMap(({ range, id }) => markersAround(doc, range, id));
	const bodies = placed.map(({ range, body }) => bodyBelow(doc, range.to, body));
	return [...markers, ...bodies].sort(byPosition);
}

/** None where a comment cannot live, such as a table: there the text goes alone. */
function commentableRanges(doc: string, range: TextRange): TextRange[] {
	try {
		return [commentableRange(doc, range)];
	} catch (error) {
		if (error instanceof CommentError) return [];
		throw error;
	}
}
