import type { EditorState } from "@codemirror/state";
import {
	addReply,
	deleteEntry,
	editEntry,
	reopenComment,
	resolveComment,
} from "../comments/edits";
import { passageOf } from "../format/parse";
import type { ParsedComment } from "../format/types";
import { addIconButton } from "../ui/buttons";
import { renderCommentList } from "../ui/comment-list";
import { Composer } from "../ui/composer";
import { Popup } from "../ui/popup";
import { renderThread } from "../ui/thread-view";
import { BRIEF } from "../ui/undo-notice";
import { commentsState } from "./comments-state";
import { messageNow } from "./message";
import { offerUndo } from "./offer-undo";
import type { OpenPopup, PopupContext, PopupHost } from "./open-popup";
import { saveChanges } from "./save-changes";
import { visibleComments } from "./visible-comments";

const LIST = "";

/** Popup of the comments on one line: a list when they are many, then one of them. */
export class CommentsPopup implements OpenPopup {
	readonly isOpen = true;
	private readonly popup: Popup;
	private readonly reply: HTMLElement;
	private readonly content: HTMLElement;
	/** Comment on screen, or the list of all of them. */
	private shown = LIST;
	/** Comments as last drawn, to leave the page alone when others change. */
	private drawn = "";
	private replyFocus: () => void = () => {};

	constructor(
		private readonly context: PopupContext,
		readonly ids: string[],
		private readonly host: PopupHost,
	) {
		this.popup = new Popup({
			...context,
			anchors: () => this.comments().map(passageOf),
			onClose: host.close,
			onDismiss: host.dismiss,
		});
		this.content = this.popup.body.createDiv({ cls: "postilla-popup-scroll" }).createDiv();
		this.reply = this.popup.body.createDiv({ cls: "postilla-popup-reply" });
		this.refresh();
	}

	/** Comments still in the note: the first one on screen comes first. */
	private comments(): ParsedComment[] {
		const existing = visibleComments(this.context.view.state).filter(({ id }) =>
			this.ids.includes(id),
		);
		const shown = existing.filter(({ id }) => id === this.shown);
		return shown.length > 0 ? shown : existing;
	}

	refresh(): void {
		const comments = this.comments();
		const next = JSON.stringify(comments.map(({ id, status, thread }) => [id, status, thread]));
		if (next !== this.drawn) {
			this.drawn = next;
			this.popup.redraw(() => this.show(comments));
		}
		this.popup.position();
	}

	private show(comments: ParsedComment[]): void {
		const [first, second] = comments;
		if (!first) this.host.close();
		else if (second) this.showList(comments);
		else this.showConversation(first);
	}

	private showList(comments: ParsedComment[]): void {
		this.setHeader(`${comments.length} commenti`);
		this.shown = LIST;
		this.reply.empty();
		this.content.empty();
		renderCommentList(this.content, comments, (id) => this.goTo(id));
	}

	private goTo(id: string): void {
		this.shown = id;
		this.refresh();
	}

	private showConversation(comment: ParsedComment): void {
		if (this.shown !== comment.id || this.reply.childElementCount === 0) {
			this.shown = comment.id;
			this.addReplyField(comment.id);
		}
		const actions = this.setHeader(comment.status === "resolved" ? "Risolto" : "Commento");
		this.addStatusButton(actions, comment);
		const entries = renderThread(this.content, comment, {
			onEdit: (index) => this.editEntry(comment, index, entries[index]),
			onDelete: (index) => this.deleteEntry(comment.id, index),
		});
	}

	/** Returns where the actions of the comment go. */
	private setHeader(title: string): HTMLElement {
		const { header } = this.popup;
		header.empty();
		this.popup.setTitle(title);
		if (this.shown !== LIST && this.ids.length > 1) {
			addIconButton(header, {
				icon: "arrow-left",
				label: "Tutti i commenti della riga",
				onClick: () => this.goTo(LIST),
			});
		}
		header.createSpan({ cls: "postilla-popup-title", text: title });
		return header;
	}

	private addStatusButton(parent: HTMLElement, { id, status }: ParsedComment): void {
		const button =
			status === "resolved"
				? { icon: "rotate-ccw", label: "Riapri", operation: reopenComment }
				: { icon: "check", label: "Risolvi", operation: resolveComment };
		addIconButton(parent, {
			...button,
			onClick: () => saveChanges(this.context.view, (doc) => button.operation(doc, id)),
		});
	}

	private addReplyField(id: string): void {
		this.reply.empty();
		const composer = new Composer(this.reply, {
			label: "Risposta",
			placeholder: "Rispondi",
			sendLabel: "Invia",
			initialText: "",
			drafts: this.context.drafts,
			draftKey: `reply:${id}`,
			onSend: (text) =>
				saveChanges(this.context.view, (doc) => addReply(doc, id, messageNow(text))),
		});
		this.replyFocus = () => composer.focus();
	}

	private editEntry(comment: ParsedComment, index: number, el?: HTMLElement): void {
		if (!el) return;
		const { drafts, view } = this.context;
		const draftKey = `edit:${comment.id}:${index}`;
		el.empty();
		const composer = new Composer(el, {
			label: "Modifica",
			placeholder: "",
			sendLabel: "Salva",
			initialText: comment.thread[index]?.text ?? "",
			drafts,
			draftKey,
			onSend: (text) => {
				const isSaved = saveChanges(view, (doc) => editEntry(doc, { id: comment.id, index }, text));
				// An unchanged text writes nothing, so the message is drawn again here.
				if (isSaved) this.redraw();
				return isSaved;
			},
		});
		this.addCancelButton(composer, draftKey);
		composer.focus();
	}

	private addCancelButton(composer: Composer, draftKey: string): void {
		const cancel = composer.actions.createEl("button", {
			cls: "postilla-composer-cancel",
			text: "Annulla",
			attr: { type: "button" },
		});
		composer.actions.prepend(cancel);
		cancel.addEventListener("click", () => {
			this.context.drafts.discard(draftKey);
			this.redraw();
		});
	}

	private redraw(): void {
		this.drawn = "";
		this.refresh();
	}

	private deleteEntry(id: string, index: number): void {
		const { view } = this.context;
		const before = view.state;
		const isDeleted = saveChanges(view, (doc) => deleteEntry(doc, { id, index }));
		if (!isDeleted) return;
		// Drafts point at messages by position, and the positions have changed.
		this.context.drafts.discardAll(`edit:${id}:`);
		// Deleting the first message deletes the comment, which has a notice of its own.
		if (index === 0) return;
		offerUndo(view, {
			message: "Risposta eliminata",
			before,
			isRestored: (state) => messageCount(state, id) >= messageCount(before, id),
			duration: BRIEF,
		});
	}

	/** Not done on opening: on a tablet it would raise the keyboard. */
	focusReply(): void {
		this.replyFocus();
	}

	position(): void {
		this.popup.position();
	}

	destroy(): void {
		this.popup.destroy();
	}
}

function messageCount(state: EditorState, id: string): number {
	return state.field(commentsState).find((comment) => comment.id === id)?.thread.length ?? 0;
}
