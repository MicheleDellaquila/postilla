import { MARKER_GUARD, startsLineText } from "../format/leading-markup";
import { findPieces, type Piece } from "../format/parse";
import type { Change } from "./changes";

/** Removes every piece of a comment and what was added around it. */
export function removalOf(doc: string, id: string): Change[] {
	return findPieces(doc)
		.filter((piece) => piece.id === id)
		.map((piece) => ({ from: startOf(doc, piece), to: piece.to, insert: "" }));
}

function startOf(doc: string, piece: Piece): number {
	const before = doc.charAt(piece.from - 1);
	const addedBefore = piece.kind === "bodies" ? before === "\n" : isGuard(doc, piece);
	return addedBefore ? piece.from - 1 : piece.from;
}

/** Document Comments also guards a closing marker, but only at the start of a line. */
function isGuard(doc: string, piece: Piece): boolean {
	const position = piece.from - 1;
	if (doc.charAt(position) !== MARKER_GUARD) return false;
	return piece.kind === "opens" || startsLineText(doc, position);
}
