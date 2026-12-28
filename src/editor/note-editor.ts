import type { EditorView } from "@codemirror/view";
import { editorInfoField, type Editor } from "obsidian";

/** Obsidian exposes the CodeMirror view on its editor, but not in the public types. */
export function viewsOf(editor: Editor): EditorView[] {
	const { cm } = editor as Editor & { cm?: EditorView };
	return cm ? [cm] : [];
}

/**
 * While a table cell is edited, Obsidian gives it an editor of its own that holds
 * only the text of the cell. A comment written there would break the table.
 */
export function isTableCell(view: EditorView): boolean {
	const editor = view.state.field(editorInfoField, false)?.editor;
	return editor !== undefined && !viewsOf(editor).includes(view);
}
