import { MARKER_GUARD } from "../format/leading-markup";
import { lineAt } from "../format/lines";
import { byPosition } from "../format/ranges";
import type { ParsedComment, TextRange } from "../format/types";

/** Everything the plugin wrote around the text, in document order. */
export function hiddenRanges(doc: string, comments: ParsedComment[]): TextRange[] {
	return comments
		.flatMap((comment) => [
			...comment.opens.map((open) => withGuard(doc, open)),
			...comment.closes.map((close) => withGuard(doc, close)),
			...hiddenBodies(doc, comment),
		])
		.sort(byPosition);
}

export function hiddenBodies(doc: string, comment: ParsedComment): TextRange[] {
	return comment.bodies.map((body) => withLineBreak(doc, body));
}

function withGuard(doc: string, marker: TextRange): TextRange {
	const guarded = doc.charAt(marker.from - 1) === MARKER_GUARD;
	return guarded ? { from: marker.from - 1, to: marker.to } : marker;
}

/** Conversations below the text, each with the line break before it. */
export function bodiesBelowText(doc: string, comments: ParsedComment[]): TextRange[] {
	return comments
		.flatMap((comment) => hiddenBodies(doc, comment))
		.filter((body) => doc.charAt(body.from) === "\n")
		.sort(byPosition);
}

/** A block alone on its lines takes one line break with it, or leaves a blank line. */
function withLineBreak(doc: string, body: TextRange): TextRange {
	const startsLine = lineAt(doc, body.from).from === body.from;
	const endsLine = lineAt(doc, body.to).to === body.to;
	if (!startsLine || !endsLine) return body;
	if (body.from > 0) return { from: body.from - 1, to: body.to };
	return { from: 0, to: Math.min(body.to + 1, doc.length) };
}
