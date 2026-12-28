import { Transaction, type EditorState } from "@codemirror/state";
import { ViewPlugin, type EditorView, type PluginValue, type ViewUpdate } from "@codemirror/view";
import { refreshQuotes } from "../comments/edits";
import { passageOf } from "../format/parse";
import { commentsState } from "./comments-state";
import { ownEdit } from "./own-edit";

/** A pause in typing: the copy does not need to follow every letter. */
const DELAY = 1000;

/** After commented text is rewritten, updates the copy kept in its conversation. */
class QuoteRefresh implements PluginValue {
	private readonly changed = new Set<string>();
	private timer = 0;

	constructor(private readonly view: EditorView) {}

	update({ transactions }: ViewUpdate): void {
		const ids = transactions.filter(isMadeHere).flatMap(rewrittenIds);
		if (ids.length === 0) return;
		ids.forEach((id) => this.changed.add(id));
		this.schedule();
	}

	private schedule(): void {
		window.clearTimeout(this.timer);
		this.timer = window.setTimeout(() => this.refresh(), DELAY);
	}

	private refresh(): void {
		// Changing the note now would interrupt a letter still being composed.
		if (this.view.composing) return this.schedule();
		const changes = refreshQuotes(this.view.state.doc.toString(), this.changed);
		this.changed.clear();
		if (changes.length === 0) return;
		this.view.dispatch({ changes, annotations: [Transaction.addToHistory.of(false), ownEdit.of(true)] });
	}

	destroy(): void {
		window.clearTimeout(this.timer);
	}
}

export const quoteRefresh = ViewPlugin.fromClass(QuoteRefresh);

/** Changes that come from the file were already saved by who made them. */
function isMadeHere(transaction: Transaction): boolean {
	return transaction.docChanged && !transaction.isUserEvent("set") && !transaction.annotation(ownEdit);
}

function rewrittenIds({ startState, state }: Transaction): string[] {
	const before = passageTexts(startState);
	return [...passageTexts(state)].filter(([id, text]) => before.get(id) !== text).map(([id]) => id);
}

function passageTexts(state: EditorState): Map<string, string> {
	return new Map(
		state.field(commentsState).map((comment) => {
			const { from, to } = passageOf(comment);
			return [comment.id, state.sliceDoc(from, to)];
		}),
	);
}
