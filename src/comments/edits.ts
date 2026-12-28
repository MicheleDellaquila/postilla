import { serializeBody } from "../format/body";
import { breakTerminator } from "../format/escape";
import { createId } from "../format/ids";
import { findPieces, parseComments, passageOf } from "../format/parse";
import { byPosition } from "../format/ranges";
import type { CommentData, ParsedComment, Reaction, TextRange } from "../format/types";
import { applyChanges, replaceRange, type Change } from "./changes";
import { CommentError } from "./errors";
import { bodyBelow, markersAround } from "./insertions";
import { removalOf } from "./removal";
import { commentableRange } from "./selection";

/** Default author of Document Comments, so both plugins recognise the same person. */
const AUTHOR = "me";

export interface Message {
	text: string;
	/** ISO-8601. */
	createdAt: string;
}

export interface EntryAddress {
	id: string;
	/** Zero-based position in the thread. */
	index: number;
}

export function addComment(doc: string, selection: TextRange, message: Message): Change[] {
	const text = requireText(message.text);
	const range = commentableRange(doc, selection);
	const id = createId(doc);
	const body = serializeBody(id, newComment(quoteOf(doc, range), { ...message, text }));
	const changes = [...markersAround(doc, range, id), bodyBelow(doc, range.to, body)];
	verifyAdded(doc, changes, id);
	return changes;
}

function requireText(text: string): string {
	const trimmed = text.trim();
	if (trimmed === "") throw new CommentError("Scrivi il testo del commento");
	return trimmed;
}

/** One line of readable text: it is only a hint to find the passage again. */
function quoteOf(doc: string, range: TextRange): string {
	const hidden = findPieces(doc)
		.filter((piece) => piece.from >= range.from && piece.to <= range.to)
		.map((piece) => ({ from: piece.from - range.from, to: piece.to - range.from, insert: "" }));
	const visible = applyChanges(doc.slice(range.from, range.to), hidden);
	return breakTerminator(visible.replace(/\s+/g, " ").replace(/"/g, "'")).trim();
}

function newComment(quote: string, { text, createdAt }: Message): CommentData {
	return {
		author: AUTHOR,
		createdAt,
		status: "open",
		quote,
		otherAttributes: [],
		thread: [{ author: AUTHOR, timestamp: createdAt, text }],
		reactions: [],
	};
}

/** Reads the result back before it is written: when in doubt, nothing changes. */
function verifyAdded(doc: string, changes: Change[], id: string): void {
	const before = parseComments(doc);
	const after = parseComments(applyChanges(doc, changes));
	const added = after.find((comment) => comment.id === id);
	const isComplete = added && isLinked(added) && added.thread.length === 1;
	const keepsOthers =
		after.length === before.length + 1 &&
		after.filter(isLinked).length === before.filter(isLinked).length + 1;
	if (!isComplete || !keepsOthers) {
		throw new CommentError("Qui il commento non si può salvare in modo sicuro");
	}
}

function isLinked(comment: ParsedComment): boolean {
	const passage = passageOf(comment);
	return passage.to > passage.from && comment.bodies.length > 0;
}

export function addReply(doc: string, id: string, message: Message): Change[] {
	const text = requireText(message.text);
	const entry = { author: AUTHOR, timestamp: message.createdAt, text };
	return updateData(doc, id, (data) => ({ ...data, thread: [...data.thread, entry] }));
}

export function editEntry(doc: string, address: EntryAddress, text: string): Change[] {
	const next = requireText(text);
	requireEntry(doc, address);
	return updateData(doc, address.id, (data) => ({
		...data,
		thread: data.thread.map((entry, index) =>
			index === address.index
				? { ...entry, author: entry.author || AUTHOR, text: next }
				: entry,
		),
	}));
}

/** Deleting the first message deletes the whole conversation. */
export function deleteEntry(doc: string, address: EntryAddress): Change[] {
	requireEntry(doc, address);
	if (address.index === 0) return deleteComment(doc, address.id);
	return updateData(doc, address.id, (data) => ({
		...data,
		thread: data.thread.filter((_, index) => index !== address.index),
		reactions: reactionsWithout(data.reactions, address.index),
	}));
}

function requireEntry(doc: string, { id, index }: EntryAddress): void {
	if (!requireComment(doc, id).thread[index]) {
		throw new CommentError("Questo messaggio non esiste più");
	}
}

/** Reactions point at messages by position, so the later ones move up. */
function reactionsWithout(reactions: Reaction[], deleted: number): Reaction[] {
	return reactions
		.filter(({ entry }) => entry !== deleted)
		.map(({ entry, content }) => ({ entry: entry > deleted ? entry - 1 : entry, content }));
}

export function resolveComment(doc: string, id: string): Change[] {
	return updateData(doc, id, (data) => ({ ...data, status: "resolved" }));
}

export function reopenComment(doc: string, id: string): Change[] {
	return updateData(doc, id, (data) => ({ ...data, status: "open" }));
}

function updateData(
	doc: string,
	id: string,
	update: (data: CommentData) => CommentData,
): Change[] {
	const comment = requireComment(doc, id);
	const [body] = comment.bodies;
	if (!body) throw new CommentError("La conversazione di questo commento manca");
	return replaceRange(doc, body, serializeBody(id, update(comment)));
}

function requireComment(doc: string, id: string): ParsedComment {
	const comment = parseComments(doc).find((candidate) => candidate.id === id);
	if (!comment) throw new CommentError("Questo commento non esiste più");
	return comment;
}

/** Keeps the copy of the text true, or a lost link could not be found again. */
export function refreshQuotes(doc: string, ids: Set<string>): Change[] {
	return parseComments(doc)
		.filter((comment) => ids.has(comment.id) && isLinked(comment))
		.flatMap((comment) => {
			const [body = { from: 0, to: 0 }] = comment.bodies;
			const quote = quoteOf(doc, passageOf(comment));
			if (quote === "" || quote === comment.quote) return [];
			return replaceRange(doc, body, serializeBody(comment.id, { ...comment, quote }));
		})
		.sort(byPosition);
}

export function deleteComment(doc: string, id: string): Change[] {
	requireComment(doc, id);
	return removalOf(doc, id);
}
