import type { EditorView } from "@codemirror/view";
import { Platform, Plugin, type Editor } from "obsidian";
import { createPostillaEditor } from "./editor/plugin";

const ADD_COMMENT = "Aggiungi commento";

/** Obsidian exposes the CodeMirror view on its editor, but not in the public types. */
function editorView(editor: Editor): EditorView | undefined {
	return (editor as Editor & { cm?: EditorView }).cm;
}

export default class PostillaPlugin extends Plugin {
	override onload(): void {
		const postilla = createPostillaEditor(this.app);
		this.registerEditorExtension(postilla.extension);

		const add = (editor: Editor): void => {
			const view = editorView(editor);
			if (view) postilla.addComment(view);
		};

		this.addCommand({
			id: "add-comment",
			name: ADD_COMMENT,
			icon: "message-square-plus",
			editorCallback: add,
		});

		this.registerEvent(
			this.app.workspace.on("editor-menu", (menu, editor) => {
				if (Platform.isMobile || !editor.somethingSelected()) return;
				menu.addItem((item) =>
					item
						.setTitle(ADD_COMMENT)
						.setIcon("message-square-plus")
						.onClick(() => add(editor)),
				);
			}),
		);
	}
}
