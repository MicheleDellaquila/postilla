import { guardAt } from "../format/leading-markup";
import type { TextRange } from "../format/types";
import type { Change } from "./changes";
import { blockEnd } from "./insertion-point";

export function markersAround(doc: string, { from, to }: TextRange, id: string): Change[] {
	return [
		{ from, to: from, insert: `${guardAt(doc, from)}<!--c:${id}-->` },
		{ from: to, to, insert: `<!--/c:${id}-->` },
	];
}

/** Writes a conversation under the paragraph or the block found at `position`. */
export function bodyBelow(doc: string, position: number, body: string): Change {
	const end = blockEnd(doc, position);
	return { from: end, to: end, insert: `\n${body}` };
}
