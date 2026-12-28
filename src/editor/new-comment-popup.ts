import type { EditorView } from "@codemirror/view";
import type { Change } from "../comments/changes";
import { addComment } from "../comments/edits";
import { CommentError } from "../comments/errors";
import { Composer } from "../ui/composer";
import { Popup } from "../ui/popup";
import { messageNow } from "./message";
import type { OpenPopup, PopupContext, PopupHost } from "./open-popup";
import { pendingRanges } from "./pending-passage";
import { saveChanges } from "./save-changes";

export interface NewCommentHost extends PopupHost {
	/** Called once the comment is in the note. */
	saved: () => void;
}

/** Popup to write a comment on the pending passage. */
export function openNewComment(context: PopupContext, host: NewCommentHost): OpenPopup {
	const { app, view } = context;
	const anchors = () => pendingRanges(view);
	const popup = new Popup({ app, view, anchors, onClose: host.close, onDismiss: host.dismiss });
	popup.setTitle("Nuovo commento");
	popup.header.createSpan({ cls: "postilla-popup-title", text: "Nuovo commento" });
	addComposer(popup, context, host).focus();
	return {
		ids: [],
		isOpen: true,
		position: popup.position,
		refresh: popup.position,
		destroy: () => popup.destroy(),
	};
}

function addComposer(popup: Popup, context: PopupContext, host: NewCommentHost): Composer {
	const { view, drafts } = context;
	return new Composer(popup.body, {
		label: "Commento",
		placeholder: "Scrivi una domanda o una nota",
		sendLabel: "Invia",
		initialText: "",
		drafts,
		draftKey: "new",
		onSend: (text) => {
			const isSaved = saveChanges(view, (doc) => commentPending(view, doc, text));
			if (isSaved) host.saved();
			return isSaved;
		},
	});
}

/** The passage may have been deleted while writing, for example by a sync. */
function commentPending(view: EditorView, doc: string, text: string): Change[] {
	const [range] = pendingRanges(view);
	if (!range) throw new CommentError("Il testo da commentare non c'è più");
	return addComment(doc, range, messageNow(text));
}
