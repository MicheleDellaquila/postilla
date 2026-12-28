import { EditorSelection, Transaction, type EditorState, type TransactionSpec } from "@codemirror/state";
import { positionAfter, type Change } from "../comments/changes";

/** The same transaction with other changes, and the cursors at the end of each one. */
export function replaceChanges(transaction: Transaction, changes: Change[]): TransactionSpec {
	const event = transaction.annotation(Transaction.userEvent);
	return {
		changes,
		...(transaction.selection ? selectionAfter(transaction.startState, changes) : {}),
		effects: transaction.effects,
		scrollIntoView: transaction.scrollIntoView,
		annotations: event === undefined ? [] : [Transaction.userEvent.of(event)],
	};
}

/** When edits and cursors do not match one to one, the editor maps the old selection. */
function selectionAfter({ selection }: EditorState, changes: Change[]): TransactionSpec {
	const insertions = changes.filter(({ insert }) => insert !== "");
	const targets = insertions.length > 0 ? insertions : changes;
	if (targets.length !== selection.ranges.length) return {};
	const cursors = targets.map(({ from }) => EditorSelection.cursor(positionAfter(changes, from)));
	return { selection: EditorSelection.create(cursors, selection.mainIndex) };
}
