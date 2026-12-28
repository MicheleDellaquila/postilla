import type { EditorState } from "@codemirror/state";
import { passageOf } from "../format/parse";
import type { ParsedComment } from "../format/types";
import { commentsState } from "./comments-state";

/** Comments with an interface, in the order of the text. */
export function visibleComments(state: EditorState): ParsedComment[] {
	return state
		.field(commentsState)
		.filter(isOnText)
		.sort((a, b) => passageOf(a).from - passageOf(b).from);
}

/** Comments on lines of code stay in the note, but have no interface here. */
function isOnText(comment: ParsedComment): boolean {
	const { from, to } = passageOf(comment);
	const isOnCode = comment.otherAttributes.some(({ key }) => key === "line");
	return from < to && comment.bodies.length > 0 && !isOnCode;
}
