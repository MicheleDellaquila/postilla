import { byPosition } from "../format/ranges";
import { applyChanges, positionAfter, type Change } from "./changes";
import { cutText, restoreComments, type CutText, type WrittenText } from "./cut-text";
import { lostComments } from "./lost-comments";
import { protectHidden, type UserEdit } from "./protected-edit";
import { removalOf } from "./removal";
import { guardMarkers, moveBodiesBelow, unguardedMarkers } from "./repairs";

/** Changes to apply in order: each step starts from the result of the previous one. */
export type Steps = Change[][];

/** An edit made while the markup is hidden: it applies to the text the user sees. */
export function followVisibleEdit(edit: UserEdit, pasted: CutText[]): Steps {
	const { doc } = edit;
	const unguarded = new Set(unguardedMarkers(doc).map(({ id }) => id));
	const steps = followTextEdit({ ...edit, changes: protectHidden(edit) }, pasted);
	const moved = withStep(doc, steps, moveBodiesBelow);
	return withStep(doc, moved, (result) => guardMarkers(result, unguarded));
}

/** Comments leave with their text, and come back with it when it is pasted. */
export function followTextEdit({ doc, comments, changes }: UserEdit, pasted: CutText[]): Steps {
	const removal = lostComments(doc, comments, changes)
		.flatMap(({ id }) => removalOf(applyChanges(doc, changes), id))
		.sort(byPosition);
	const written = writtenTexts(changes, removal);
	return pasted.reduce(
		(steps, cut) =>
			withStep(doc, steps, (result) => written.flatMap((text) => restoreComments(result, text, cut))),
		[changes, removal],
	);
}

function withStep(doc: string, steps: Steps, next: (doc: string) => Change[]): Steps {
	return [...steps, next(steps.reduce(applyChanges, doc))];
}

/** Where the new text is, once the comments of the deleted one are gone. */
function writtenTexts(changes: Change[], removal: Change[]): WrittenText[] {
	return changes
		.filter(({ insert }) => insert !== "")
		.map(({ from, insert }) => ({
			from: positionAfter(removal, positionAfter(changes, from) - insert.length),
			text: insert,
		}));
}

/** Dragging text is a cut and a paste in one edit. */
export function draggedTexts({ doc, comments, changes }: UserEdit): CutText[] {
	return changes
		.filter(({ from, to }) => from < to)
		.map((range) => cutText(doc, range, lostComments(doc, comments, [{ ...range, insert: "" }])));
}
