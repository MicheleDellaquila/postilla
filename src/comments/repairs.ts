import { guardAt, MARKER_GUARD } from "../format/leading-markup";
import { findPieces, type Piece } from "../format/parse";
import { byPosition } from "../format/ranges";
import type { TextRange } from "../format/types";
import type { Change } from "./changes";
import { bodyBelow } from "./insertions";

/** Moves below the text the conversations that now have some on their last line. */
export function moveBodiesBelow(doc: string): Change[] {
	return bodyRuns(doc)
		.filter(({ to }) => to < doc.length && doc.charAt(to) !== "\n")
		.flatMap(({ from, to }) => [
			{ from, to, insert: "" },
			bodyBelow(doc, to, doc.slice(from + 1, to)),
		])
		.sort(byPosition);
}

/** Conversations one below the other move together, each with the line break before it. */
function bodyRuns(doc: string): TextRange[] {
	return findPieces(doc)
		.filter(({ kind, from }) => kind === "bodies" && doc.charAt(from - 1) === "\n")
		.reduce<TextRange[]>((runs, body) => {
			const last = runs[runs.length - 1];
			if (last?.to !== body.from - 1) return [...runs, { from: body.from - 1, to: body.to }];
			return [...runs.slice(0, -1), { from: last.from, to: body.to }];
		}, []);
}

/** Adds the guard to the markers that start their line only since the last edit. */
export function guardMarkers(doc: string, unguardedBefore: Set<string>): Change[] {
	return unguardedMarkers(doc)
		.filter(({ id }) => !unguardedBefore.has(id))
		.map(({ from }) => ({ from, to: from, insert: MARKER_GUARD }));
}

export function unguardedMarkers(doc: string): Piece[] {
	return findPieces(doc).filter(
		({ kind, from }) =>
			kind === "opens" && doc.charAt(from - 1) !== MARKER_GUARD && guardAt(doc, from) !== "",
	);
}
