import { passageOf } from "../format/parse";
import { subtract } from "../format/ranges";
import type { ParsedComment, TextRange } from "../format/types";
import type { Change } from "./changes";
import { hiddenRanges } from "./hidden-ranges";

/** Comments whose text is all deleted by the changes, and not written again. */
export function lostComments(
	doc: string,
	comments: ParsedComment[],
	changes: Change[],
): ParsedComment[] {
	const hidden = hiddenRanges(doc, comments);
	const hasText = (comment: ParsedComment, removed: TextRange[]) =>
		subtract(passageOf(comment), [...hidden, ...removed]).some(
			({ from, to }) => doc.slice(from, to).trim() !== "",
		);
	return comments
		.filter((comment) => comment.bodies.length > 0 && hasText(comment, []))
		.filter((comment) => !hasText(comment, changes) && !isRewritten(comment, changes));
}

function isRewritten(comment: ParsedComment, changes: Change[]): boolean {
	const passage = passageOf(comment);
	return changes.some(({ from, to, insert }) => {
		const isInside = from >= passage.from && to <= passage.to && insert.trim() !== "";
		return isInside || insert.includes(`<!--c:${comment.id}-->`);
	});
}
