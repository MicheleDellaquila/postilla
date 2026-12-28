import { StateField, type EditorState } from "@codemirror/state";
import { parseComments } from "../format/parse";
import type { ParsedComment } from "../format/types";

/** Comments of the open note, read again whenever its text changes. */
export const commentsState = StateField.define<ParsedComment[]>({
	create: (state) => parseComments(state.doc.toString()),
	update: (comments, transaction) =>
		transaction.docChanged ? parseComments(transaction.newDoc.toString()) : comments,
});

export function hasComments(ids: string[]): (state: EditorState) => boolean {
	return (state) => {
		const present = new Set(state.field(commentsState).map(({ id }) => id));
		return ids.every((id) => present.has(id));
	};
}
