import type { Extension, Transaction } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { commentsState } from "./comments-state";
import { offerUndo } from "./offer-undo";

/** Tells when comments are deleted, also with their text, and offers them back. */
export function deletedCommentsNotice(): Extension {
	return EditorView.updateListener.of(({ view, transactions }) => {
		for (const transaction of transactions.filter(isDeletion)) {
			const ids = deletedIds(transaction);
			if (ids.length === 0) continue;
			offerUndo(view, {
				message: ids.length === 1 ? "Commento eliminato" : `${ids.length} commenti eliminati`,
				before: transaction.startState,
				isRestored: (state) => {
					const present = new Set(state.field(commentsState).map(({ id }) => id));
					return ids.every((id) => present.has(id));
				},
			});
		}
	});
}

/** Text that was cut is on its way to another place, and its comments with it. */
function isDeletion(transaction: Transaction): boolean {
	const isEdit = transaction.isUserEvent("input") || transaction.isUserEvent("delete");
	return transaction.docChanged && isEdit && !transaction.isUserEvent("delete.cut");
}

function deletedIds({ startState, state }: Transaction): string[] {
	const left = new Set(state.field(commentsState).map(({ id }) => id));
	return startState
		.field(commentsState)
		.map(({ id }) => id)
		.filter((id) => !left.has(id));
}
