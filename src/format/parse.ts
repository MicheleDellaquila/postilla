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

const PIECE_START = /<!--(?:(\/?)c:([A-Za-z0-9]+)-->|co:([A-Za-z0-9]+))/g;
const BODY_END = "-->";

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
	const pieces: Piece[] = [];
	let end = 0;
	for (const match of doc.matchAll(PIECE_START)) {
		const isText = match.index < end || code.some((range) => contains(range, match.index));
		const found = isText ? [] : pieceAt(doc, match);
		pieces.push(...found);
		end = found[0]?.to ?? end;
	}
	return pieces;
}

function pieceAt(doc: string, match: RegExpExecArray): Piece[] {
	const [text, slash, markerId, bodyId] = match;
	const from = match.index;
	const start = from + text.length;
	if (bodyId !== undefined) return bodyAt(doc, { from, to: start }, bodyId);
	const kind = slash === "/" ? "closes" : "opens";
	return [{ kind, id: markerId ?? "", header: "", content: "", from, to: start }];
}

/** Searched by hand: a pattern would read the rest of the note at every start. */
function bodyAt(doc: string, start: TextRange, id: string): Piece[] {
	const end = doc.indexOf(BODY_END, start.to);
	if (end < 0) return [];
	const [header = "", ...lines] = doc.slice(start.to, end).split("\n");
	const range = { from: start.from, to: end + BODY_END.length };
	return [{ kind: "bodies", id, header, content: lines.join("\n"), ...range }];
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
