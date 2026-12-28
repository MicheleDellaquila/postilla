import type { Extension } from "@codemirror/state";
import { ViewPlugin, type EditorView } from "@codemirror/view";
import { Notice, type App } from "obsidian";
import { commentsState } from "./comments-state";
import { deletedCommentsNotice } from "./deleted-comments";
import { hiddenMarkupExtension } from "./hidden-markup";
import { orphanCheck } from "./orphan-check";
import { passageMarks } from "./passage-marks";
import { pendingPassage } from "./pending-passage";
import { PostillaView } from "./postilla-view";
import { quoteRefresh } from "./quote-refresh";
import { userEditsExtension } from "./user-edits";

export interface PostillaEditor {
	extension: Extension;
	/** Opens the popup on the selection, or explains what is missing. */
	addComment(view: EditorView): void;
}

export function createPostillaEditor(app: App): PostillaEditor {
	const plugin = ViewPlugin.define((view) => new PostillaView(view, app));
	return {
		extension: [
			commentsState,
			hiddenMarkupExtension,
			passageMarks,
			pendingPassage,
			userEditsExtension(),
			deletedCommentsNotice(),
			quoteRefresh,
			orphanCheck(app),
			plugin,
		],
		addComment(view) {
			const { from, to, empty } = view.state.selection.main;
			if (empty) new Notice("Seleziona il testo da commentare");
			else view.plugin(plugin)?.write({ from, to });
		},
	};
}
