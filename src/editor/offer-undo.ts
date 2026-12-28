import { undo, undoDepth } from "@codemirror/commands";
import type { EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { Notice } from "obsidian";
import { showUndoNotice, type UndoNotice } from "../ui/undo-notice";
import { pathOf } from "./note-editor";

/** Something just deleted that the user may want back. */
export interface Deletion extends UndoNotice {
	/** The note before the deletion. */
	before: EditorState;
	isRestored: (state: EditorState) => boolean;
}

export function offerUndo(view: EditorView, deletion: Deletion): void {
	showUndoNotice(deletion, () => {
		if (isSameNote(view, deletion)) undoDeletion(view, deletion);
		if (deletion.isRestored(view.state)) return;
		new Notice("Non posso annullare: la nota non è più aperta in modifica");
	});
}

/** Obsidian uses the same editor for the next note, which has a history of its own. */
function isSameNote(view: EditorView, { before }: Deletion): boolean {
	return view.dom.isConnected && pathOf(view.state) === pathOf(before);
}

/** What was written after the deletion goes first, and never what came before it. */
function undoDeletion(view: EditorView, { before, isRestored }: Deletion): void {
	const oldest = Math.max(undoDepth(before), 1);
	while (!isRestored(view.state) && undoDepth(view.state) >= oldest) {
		if (!undo(view)) return;
	}
}
