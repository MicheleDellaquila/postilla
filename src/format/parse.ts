import { codeRanges } from "./blocks";
import { parseBody } from "./body";
import { contains } from "./ranges";
import type { ParsedComment, TextRange } from "./types";

type PieceKind = "opens" | "closes" | "bodies";

/** One marker or one conversation block. */
export interface Piece extends TextRange {
	kind: PieceKind;
	id: string;
	header: string;
	content: string;
}

const PIECE =
	/<!--(?:(\/?)c:([A-Za-z0-9]+)-->|co:([A-Za-z0-9]+)((?:(?!-->)[^\n])*)\n?([\s\S]*?)-->)/g;

/** Every comment in a note, in order of first appearance. */
export function parseComments(doc: string): ParsedComment[] {
	const comments = new Map<string, ParsedComment>();
	for (const piece of findPieces(doc)) {
		const comment = comments.get(piece.id) ?? emptyComment(piece.id);
		comments.set(piece.id, withPiece(comment, piece));
	}
	return [...comments.values()];
}

/** Markers and blocks in document order. Those written inside code are plain text. */
export function findPieces(doc: string): Piece[] {
	const code = codeRanges(doc);
	const search = new RegExp(PIECE);
	const pieces: Piece[] = [];
	for (let match = search.exec(doc); match; match = search.exec(doc)) {
		const start = match.index;
		// An example in code must not run on and swallow a real comment after it.
		if (code.some((range) => contains(range, start))) search.lastIndex = start + 1;
		else pieces.push(toPiece(match));
	}
	return pieces;
}

function toPiece(match: RegExpExecArray): Piece {
	const [text, slash, markerId, bodyId, header, content] = match;
	const markerKind = slash === "/" ? "closes" : "opens";
	return {
		kind: markerId === undefined ? "bodies" : markerKind,
		id: markerId ?? bodyId ?? "",
		header: header ?? "",
		content: content ?? "",
		from: match.index,
		to: match.index + text.length,
	};
}

function emptyComment(id: string): ParsedComment {
	return { id, opens: [], closes: [], bodies: [], ...parseBody("", "") };
}

function withPiece(comment: ParsedComment, piece: Piece): ParsedComment {
	const range = { from: piece.from, to: piece.to };
	const next = { ...comment, [piece.kind]: [...comment[piece.kind], range] };
	const isFirstBody = piece.kind === "bodies" && comment.bodies.length === 0;
	return isFirstBody ? { ...next, ...parseBody(piece.header, piece.content) } : next;
}

/** The commented text, between the two markers. Empty when the link is broken. */
export function passageOf(comment: ParsedComment): TextRange {
	const [open] = comment.opens;
	const [close] = comment.closes;
	if (!open || !close || open.to > close.from) return { from: 0, to: 0 };
	return { from: open.to, to: close.from };
}
