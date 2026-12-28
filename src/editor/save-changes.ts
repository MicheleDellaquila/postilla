import { isolateHistory } from "@codemirror/commands";
import type { EditorView } from "@codemirror/view";
import type { Change } from "../comments/changes";
import { orNotice } from "./refusals";

/**
 * Applies an operation to the note as it is now, as a single step to undo.
 * Tells whether it was saved.
 */
export function saveChanges(view: EditorView, operation: (doc: string) => Change[]): boolean {
	const [changes] = orNotice(() => operation(view.state.doc.toString()));
	if (!changes) return false;
	if (changes.length > 0) {
		view.dispatch({ changes, annotations: isolateHistory.of("full"), userEvent: "input" });
	}
	return true;
}
