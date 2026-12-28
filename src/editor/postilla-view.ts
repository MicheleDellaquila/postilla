import type { EditorView, PluginValue, ViewUpdate } from "@codemirror/view";
import { Platform, type App } from "obsidian";
import { commentableRange } from "../comments/selection";
import { passageOf } from "../format/parse";
import { contains } from "../format/ranges";
import type { TextRange } from "../format/types";
import { AddButton } from "../ui/add-button";
import { Drafts } from "../ui/drafts";
import { MarginIcons } from "../ui/margin-icons";
import { CommentsPopup } from "./comments-popup";
import { openNewComment, type NewCommentHost } from "./new-comment-popup";
import { isTableCell } from "./note-editor";
import { NO_POPUP, type OpenPopup, type PopupContext } from "./open-popup";
import { PASSAGE_CLASS } from "./passage-marks";
import { clearPending, markPending, pendingRanges } from "./pending-passage";
import { orNotice } from "./refusals";
import { visibleComments } from "./visible-comments";

/** Interface of one editor. Obsidian rebuilds it when another note opens. */
export class PostillaView implements PluginValue {
	/** Only on touch: on desktop the context menu does its job. */
	private readonly buttons: AddButton[];
	private readonly icons: MarginIcons;
	private readonly drafts = new Drafts();
	private popup = NO_POPUP;
	/** Popup closed by the tap in progress: that tap must not open it again. */
	private justDismissed: string[] = [];

	constructor(
		private readonly view: EditorView,
		private readonly app: App,
	) {
		this.buttons = Platform.isMobile ? [new AddButton(view, (range) => this.write(range))] : [];
		this.icons = new MarginIcons(
			view,
			() => visibleComments(view.state),
			(ids) => this.openFromIcon(ids),
		);
		view.scrollDOM.addEventListener("scroll", this.onScroll, { passive: true });
		view.contentDOM.addEventListener("click", this.onTextClick);
		view.dom.ownerDocument.addEventListener("pointerdown", this.onPointerDown, true);
	}

	update(update: ViewUpdate): void {
		if (update.docChanged || update.viewportChanged || update.geometryChanged) this.icons.update();
		if (update.docChanged) this.popup.refresh();
		else if (update.geometryChanged) this.popup.position();
		// The note mirrors the selection of a cell, and its button explains the refusal.
		if (this.popup.isOpen || isTableCell(this.view)) return;
		if (update.selectionSet || update.docChanged) this.buttons.forEach((b) => b.followSelection());
		else if (update.geometryChanged) this.buttons.forEach((b) => b.position());
	}

	/** Opens the popup to comment on a selection, or explains why it cannot be done. */
	write(selection: TextRange): void {
		this.dismiss();
		this.buttons.forEach((button) => button.hide());
		const [range] = orNotice(() => commentableRange(this.view.state.doc.toString(), selection));
		if (!range) return;
		this.view.dispatch({ effects: markPending.of(range) });
		this.popup = openNewComment(this.context(), this.host);
	}

	/** The pending passage is now the one of the new comment, which is shown in its place. */
	private showSaved(): void {
		const [passage] = pendingRanges(this.view);
		if (!passage) return;
		// Left selected, the text would offer to be commented again.
		this.view.dispatch({ selection: { anchor: passage.to } });
		this.openFromIcon(this.commentAt(passage.from));
	}

	private openFromIcon(ids: string[]): void {
		const popup = this.read(ids);
		if (!Platform.isMobile) popup.forEach((opened) => opened.focusReply());
	}

	/** Opens existing comments, unless this same tap has just closed them. */
	private read(ids: string[]): CommentsPopup[] {
		if (ids.length === 0 || ids.join() === this.justDismissed.join()) return [];
		this.dismiss();
		this.buttons.forEach((button) => button.hide());
		const popup = new CommentsPopup(this.context(), ids, this.host);
		this.popup = popup;
		return [popup];
	}

	private context(): PopupContext {
		return { app: this.app, view: this.view, drafts: this.drafts };
	}

	private readonly host: NewCommentHost = {
		close: () => {
			this.dismiss();
			this.view.focus();
			// The passage may still be selected, so it can be commented again.
			this.buttons.forEach((button) => button.followSelection());
		},
		dismiss: () => this.dismiss(),
		saved: () => this.showSaved(),
	};

	private dismiss(): void {
		const closed: OpenPopup = this.popup;
		this.popup = NO_POPUP;
		closed.destroy();
		if (closed.isOpen && closed.ids.length === 0) {
			this.view.dispatch({ effects: clearPending.of(true) });
		}
	}

	/** Registered before the one of any popup, so it sees what the tap will close. */
	private readonly onPointerDown = (): void => {
		this.justDismissed = this.popup.ids;
	};

	private readonly onTextClick = (event: MouseEvent): void => {
		const target = event.target instanceof Element ? event.target : this.view.contentDOM;
		const passage = target.closest(`.${PASSAGE_CLASS}`);
		if (!passage || !this.view.state.selection.main.empty) return;
		const position = this.view.posAtDOM(passage);
		this.read(this.commentAt(position));
	};

	private commentAt(position: number): string[] {
		return visibleComments(this.view.state)
			.filter((comment) => contains(passageOf(comment), position))
			.map((comment) => comment.id);
	}

	private readonly onScroll = (): void => {
		this.popup.position();
		this.buttons.forEach((button) => button.position());
	};

	destroy(): void {
		this.view.scrollDOM.removeEventListener("scroll", this.onScroll);
		this.view.contentDOM.removeEventListener("click", this.onTextClick);
		this.view.dom.ownerDocument.removeEventListener("pointerdown", this.onPointerDown, true);
		this.popup.destroy();
		this.icons.destroy();
		this.buttons.forEach((button) => button.destroy());
	}
}
