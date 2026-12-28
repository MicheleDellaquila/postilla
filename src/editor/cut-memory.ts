import type { EditorState, Transaction } from "@codemirror/state";
import { cutText, type CutText } from "../comments/cut-text";
import type { TextRange } from "../format/types";
import { commentsState } from "./comments-state";
import { pathOf } from "./note-editor";

/** The last text cut, so that pasting it in the same note brings its comments back. */
export class CutMemory {
	private path = "";
	private cuts: CutText[] = [];

	remember(transactions: readonly Transaction[]): void {
		for (const transaction of transactions) {
			if (!transaction.isUserEvent("delete.cut")) continue;
			this.path = pathOf(transaction.startState);
			this.cuts = cutsOf(transaction);
		}
	}

	cutFrom(state: EditorState): CutText[] {
		return pathOf(state) === this.path ? this.cuts : [];
	}
}

function cutsOf({ startState, state }: Transaction): CutText[] {
	const left = new Set(state.field(commentsState).map(({ id }) => id));
	const lost = startState.field(commentsState).filter(({ id }) => !left.has(id));
	if (lost.length === 0 || startState.selection.ranges.length > 1) return [];
	return [cutText(startState.doc.toString(), cutRange(startState), lost)];
}

/** Without a selection, the whole line is cut. */
function cutRange({ doc, selection }: EditorState): TextRange {
	return selection.main.empty ? doc.lineAt(selection.main.head) : selection.main;
}
