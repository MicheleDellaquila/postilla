import type { EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { editorInfoField, MarkdownView, type Editor } from "obsidian";

/** Obsidian exposes the CodeMirror view on its editor, but not in the public types. */
export function viewsOf(editor: Editor): EditorView[] {
	const { cm } = editor as Editor & { cm?: EditorView };
	return cm ? [cm] : [];
}

export function pathOf(state: EditorState): string {
	return state.field(editorInfoField, false)?.file?.path ?? "";
}

/**
 * While a table cell is edited, Obsidian gives it an editor of its own that holds
 * only the text of the cell. A comment written there would break the table.
 */
export function isTableCell(view: EditorView): boolean {
	const editor = view.state.field(editorInfoField, false)?.editor;
	return editor !== undefined && !viewsOf(editor).includes(view);
}

/** Only for a note in its own tab: not for a cell, a canvas card or a preview. */
export function isNoteInEditMode(view: EditorView): boolean {
	const note = view.state.field(editorInfoField, false);
	return note instanceof MarkdownView && note.getMode() === "source" && !isTableCell(view);
}
