import { isolateHistory } from "@codemirror/commands";
import type { EditorView } from "@codemirror/view";
import { Notice } from "obsidian";
import type { Change } from "../comments/changes";
import { CommentError } from "../comments/errors";

/**
 * Applies an operation to the note as it is now, as a single step to undo.
 * Tells whether it was saved: when it is refused, the user reads why.
 */
export function saveChanges(view: EditorView, operation: (doc: string) => Change[]): boolean {
	try {
		const changes = operation(view.state.doc.toString());
		if (changes.length > 0) {
			view.dispatch({ changes, annotations: isolateHistory.of("full"), userEvent: "input" });
		}
		return true;
	} catch (error) {
		if (!(error instanceof CommentError)) throw error;
		new Notice(error.message);
		return false;
	}
}
