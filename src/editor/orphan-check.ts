import { isolateHistory } from "@codemirror/commands";
import { Transaction, type Extension } from "@codemirror/state";
import { ViewPlugin, type EditorView, type PluginValue } from "@codemirror/view";
import { Notice, type App, type EventRef } from "obsidian";
import type { Change } from "../comments/changes";
import { checkOrphans, removeComments } from "../comments/orphans";
import type { ParsedComment } from "../format/types";
import { UNTIL_TAPPED } from "../ui/undo-notice";
import { hasComments } from "./comments-state";
import { isNoteInEditMode, pathOf } from "./note-editor";
import { offerUndo } from "./offer-undo";
import { ownEdit } from "./own-edit";

const WARNING_DURATION = 12000;

/** Looks for comments left without their text, each time a note opens for editing. */
export function orphanCheck(app: App): Extension {
	const checked = new Set<string>();
	return ViewPlugin.define((view) => new OrphanCheck(view, app, checked));
}

/** One per open note. */
class OrphanCheck implements PluginValue {
	private isEditing = false;
	private readonly layoutChange: EventRef;
	private readonly opening: number;

	constructor(
		private readonly view: EditorView,
		private readonly app: App,
		/** Decided once per session, or undoing a deletion would only delay it. */
		private readonly checked: Set<string>,
	) {
		// An editor cannot be changed while it is being built.
		this.opening = window.setTimeout(() => this.followMode(), 0);
		this.layoutChange = app.workspace.on("layout-change", () => this.followMode());
	}

	/** Obsidian prepares the editor in reading view too, where nothing must change. */
	private followMode(): void {
		const wasEditing = this.isEditing;
		this.isEditing = isNoteInEditMode(this.view);
		if (this.isEditing && !wasEditing) this.check();
	}

	private check(): void {
		const path = pathOf(this.view.state);
		const doc = this.view.state.doc.toString();
		const { links, lost, unsure } = checkOrphans(doc, this.checkedIn(path));
		[...lost, ...unsure].forEach(({ id }) => this.checked.add(`${path}#${id}`));
		if (links.length > 0) linkAgain(this.view, links);
		if (lost.length > 0) deleteLost(this.view, lost);
		if (unsure.length > 0) new Notice(unsureMessage(unsure), WARNING_DURATION);
	}

	private checkedIn(path: string): Set<string> {
		const prefix = `${path}#`;
		const keys = [...this.checked].filter((key) => key.startsWith(prefix));
		return new Set(keys.map((key) => key.slice(prefix.length)));
	}

	destroy(): void {
		window.clearTimeout(this.opening);
		this.app.workspace.offref(this.layoutChange);
	}
}

/** Out of the history: undoing it by chance would break the link again, unseen. */
function linkAgain(view: EditorView, links: Change[][]): void {
	const annotations = [Transaction.addToHistory.of(false), ownEdit.of(true)];
	view.dispatch(...links.map((changes) => ({ changes, annotations, sequential: true })));
}

function deleteLost(view: EditorView, lost: ParsedComment[]): void {
	const before = view.state;
	view.dispatch({
		changes: removeComments(before.doc.toString(), lost),
		annotations: [isolateHistory.of("full"), ownEdit.of(true)],
	});
	offerUndo(view, {
		message: lostMessage(lost),
		before,
		isRestored: hasComments(lost.map(({ id }) => id)),
		duration: UNTIL_TAPPED,
	});
}

function lostMessage(lost: ParsedComment[]): string {
	const [first, second] = lost;
	if (!first || second) return `${lost.length} commenti eliminati: il loro testo non c'è più`;
	return `Commento eliminato: il testo «${excerptOf(first)}» non c'è più`;
}

function unsureMessage(unsure: ParsedComment[]): string {
	const [first, second] = unsure;
	const ending = "Non è cambiato nulla: apri la modalità sorgente per sistemare";
	if (!first || second) return `${unsure.length} commenti non trovano più il loro testo. ${ending}`;
	return `Il commento «${excerptOf(first)}» non trova più il suo testo con certezza. ${ending}`;
}

const EXCERPT_LENGTH = 40;

/** The commented text, or the message when no copy of the text was kept. */
function excerptOf({ quote, thread }: ParsedComment): string {
	const text = quote || (thread[0]?.text ?? "");
	return text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH).trimEnd()}…` : text;
}
