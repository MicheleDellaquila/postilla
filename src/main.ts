import { Notice, Platform, Plugin, type App, type Editor, type Menu } from "obsidian";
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
		this.app.workspace.onLayoutReady(() => warnAboutDocumentComments(this.app));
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

/** Both plugins would draw and change the same comments. */
function warnAboutDocumentComments(app: App): void {
	const { plugins } = app as App & { plugins?: { enabledPlugins?: Set<string> } };
	if (!plugins?.enabledPlugins?.has("document-comments")) return;
	new Notice("Document Comments è attivo e usa gli stessi commenti di Postilla. Disattivalo nelle impostazioni dei plugin", 12000);
}
