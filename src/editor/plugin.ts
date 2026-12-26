import type { Extension } from "@codemirror/state";
import { EditorView, ViewPlugin, type PluginValue, type ViewUpdate } from "@codemirror/view";
import { Notice, Platform, type App } from "obsidian";
import type { TextRange } from "../format/types";
import { AddButton } from "../ui/add-button";
import { Popup } from "../ui/popup";
import { commentsState } from "./comments-state";
import { pendingRange, readPendingRange, setPendingRange } from "./decorations";
import { hiddenMarkupExtension } from "./hidden-markup";
import { passageMarks } from "./passage-marks";

/** Button and popup of one editor. Obsidian rebuilds it when another note opens. */
class PostillaView implements PluginValue {
	private readonly button: AddButton | null;
	private popup: Popup | null = null;

	constructor(
		private readonly view: EditorView,
		private readonly app: App,
	) {
		this.button = Platform.isMobile ? new AddButton(view, (range) => this.open(range)) : null;
		view.scrollDOM.addEventListener("scroll", this.onScroll, { passive: true });
	}

	update(update: ViewUpdate): void {
		if (this.popup) {
			if (update.docChanged || update.geometryChanged) this.popup.position();
			return;
		}
		if (update.selectionSet || update.docChanged) this.button?.update();
		else if (update.geometryChanged) this.button?.position();
	}

	open(range: TextRange): void {
		this.close(false);
		this.button?.hide();
		this.view.dispatch({ effects: setPendingRange.of(range) });
		this.popup = new Popup({
			app: this.app,
			view: this.view,
			range: () => readPendingRange(this.view),
			onSend: () => {
				new Notice("Prova: il commento non viene ancora salvato.");
				this.close(true);
			},
			onClose: (refocus) => this.close(refocus),
		});
	}

	destroy(): void {
		this.view.scrollDOM.removeEventListener("scroll", this.onScroll);
		this.popup?.destroy();
		this.popup = null;
		this.button?.destroy();
	}

	private close(refocus: boolean): void {
		if (!this.popup) return;
		this.popup.destroy();
		this.popup = null;
		this.view.dispatch({ effects: setPendingRange.of(null) });
		if (!refocus) return;
		this.view.focus();
		// The passage is still selected, so it can be commented again.
		this.button?.update();
	}

	private readonly onScroll = (): void => {
		this.popup?.position();
		this.button?.position();
	};
}

export interface PostillaEditor {
	extension: Extension;
	/** Opens the popup on the selection, or explains what is missing. */
	addComment(view: EditorView): void;
}

export function createPostillaEditor(app: App): PostillaEditor {
	const plugin = ViewPlugin.define((view) => new PostillaView(view, app));
	return {
		extension: [commentsState, hiddenMarkupExtension, passageMarks, pendingRange, plugin],
		addComment(view) {
			const { from, to, empty } = view.state.selection.main;
			if (empty) new Notice("Seleziona il testo da commentare");
			else view.plugin(plugin)?.open({ from, to });
		},
	};
}
