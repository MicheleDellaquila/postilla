import { Platform, Plugin, type Editor, type Menu } from "obsidian";
import { createPostillaEditor, type PostillaEditor } from "./editor/plugin";
import { viewsOf } from "./editor/note-editor";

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

function addComment(postilla: PostillaEditor, editor: Editor): void {
	viewsOf(editor).forEach((view) => postilla.addComment(view));
}
