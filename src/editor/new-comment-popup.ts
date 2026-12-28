import type { EditorView } from "@codemirror/view";
import { Notice, type App } from "obsidian";
import { Composer } from "../ui/composer";
import type { Drafts } from "../ui/drafts";
import { Popup } from "../ui/popup";
import type { OpenPopup, PopupHost } from "./open-popup";
import { pendingRanges } from "./pending-passage";

interface Context {
	app: App;
	view: EditorView;
	drafts: Drafts;
}

/** Popup to write a comment on the pending passage. */
export function openNewComment({ app, view, drafts }: Context, host: PopupHost): OpenPopup {
	const anchors = () => pendingRanges(view);
	const popup = new Popup({ app, view, anchors, onClose: host.close, onDismiss: host.dismiss });
	popup.setTitle("Nuovo commento");
	popup.header.createSpan({ cls: "postilla-popup-title", text: "Nuovo commento" });
	addComposer(popup, drafts, host).focus();
	return {
		ids: [],
		isOpen: true,
		position: popup.position,
		refresh: popup.position,
		destroy: () => popup.destroy(),
	};
}

function addComposer(popup: Popup, drafts: Drafts, host: PopupHost): Composer {
	return new Composer(popup.body, {
		label: "Commento",
		placeholder: "Scrivi una domanda o una nota",
		sendLabel: "Invia",
		initialText: "",
		drafts,
		draftKey: "new",
		onSend: () => {
			new Notice("Prova: il commento non viene ancora salvato.");
			host.close();
			return true;
		},
	});
}
