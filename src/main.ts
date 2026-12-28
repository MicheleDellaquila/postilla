import type { EditorView } from "@codemirror/view";
import { Platform, Plugin, type Editor, type Menu } from "obsidian";
import { createPostillaEditor, type PostillaEditor } from "./editor/plugin";

const ADD_COMMENT = { title: "Aggiungi commento", icon: "message-square-plus" };

export default class PostillaPlugin extends Plugin {
	override onload(): void {
		const postilla = createPostillaEditor(this.app);
		this.registerEditorExtension(postilla.extension);
		this.addCommand({
			id: "add-comment",
			name: ADD_COMMENT.title,
			icon: ADD_COMMENT.icon,
			editorCallback: (editor) => addComment(postilla, editor),
		});
		this.registerEvent(
			this.app.workspace.on("editor-menu", (menu, editor) => {
				if (Platform.isMobile || !editor.somethingSelected()) return;
				addMenuItem(menu, () => addComment(postilla, editor));
			}),
		);
	}
}

function addMenuItem(menu: Menu, onClick: () => void): void {
	menu.addItem((item) =>
		item.setTitle(ADD_COMMENT.title).setIcon(ADD_COMMENT.icon).onClick(onClick),
	);
}

/** Obsidian exposes the CodeMirror view on its editor, but not in the public types. */
function addComment(postilla: PostillaEditor, editor: Editor): void {
	const { cm } = editor as Editor & { cm?: EditorView };
	if (cm) postilla.addComment(cm);
}
