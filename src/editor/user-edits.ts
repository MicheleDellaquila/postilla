import { EditorState, Transaction, type Extension, type TransactionSpec } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { editorLivePreviewField, Notice } from "obsidian";
import { applyChanges, type Change } from "../comments/changes";
import { textToPaste, textWithoutComments, type CutText } from "../comments/cut-text";
import { hiddenRanges } from "../comments/hidden-ranges";
import { skipHiddenLines, type UserEdit } from "../comments/protected-edit";
import { draggedTexts, followTextEdit, followVisibleEdit } from "../comments/user-edits";
import { parseComments, passageOf } from "../format/parse";
import type { ParsedComment } from "../format/types";
import { commentsState } from "./comments-state";
import { CutMemory } from "./cut-memory";
import { ownEdit } from "./own-edit";
import { replaceChanges } from "./replace-changes";

type Filtered = TransactionSpec | readonly TransactionSpec[];

const USER_EVENTS = ["input", "delete", "move"];

/** Keeps comments and text together while the user writes, deletes, cuts and pastes. */
export function userEditsExtension(): Extension {
	const memory = new CutMemory();
	return [
		EditorState.transactionFilter.of((transaction) => followEdit(transaction, memory)),
		EditorView.updateListener.of((update) => memory.remember(update.transactions)),
		EditorView.clipboardOutputFilter.of((text, state) =>
			textWithoutComments(text, new Set(commentsOf(state).map(({ id }) => id))),
		),
	];
}

function followEdit(transaction: Transaction, memory: CutMemory): Filtered {
	if (!transaction.docChanged || transaction.annotation(ownEdit)) return transaction;
	const edit = userEditOf(transaction);
	if (transaction.isUserEvent("move.line")) return moveLine(transaction, edit);
	if (transaction.isUserEvent("move.drop")) return followText(transaction, edit, draggedTexts(edit));
	if (transaction.isUserEvent("input.paste")) {
		return followPaste(transaction, edit, memory.cutFrom(transaction.startState));
	}
	// Most edits are far from any marker, and must stay as fast as without the plugin.
	if (!isNearMarkup(edit)) return transaction;
	if (USER_EVENTS.some((event) => transaction.isUserEvent(event))) return followText(transaction, edit, []);
	return isUnnamedCut(transaction, edit) ? followCut(transaction, edit) : followCommand(transaction, edit);
}

function userEditOf({ startState, changes }: Transaction): UserEdit {
	const edits: Change[] = [];
	changes.iterChanges((from, to, ...[, , text]) => {
		edits.push({ from, to, insert: text.toString() });
	});
	return {
		doc: startState.doc.toString(),
		comments: commentsOf(startState),
		changes: edits,
		cursors: startState.selection.ranges.map(({ head }) => head),
	};
}

function commentsOf(state: EditorState): ParsedComment[] {
	return state.field(commentsState, false) ?? [];
}

/** Moving a line takes the next one, which can be half of a hidden conversation. */
function moveLine(transaction: Transaction, { comments }: UserEdit): Filtered {
	const after = new Set(parseComments(transaction.newDoc.toString()).filter(isWhole).map(({ id }) => id));
	if (comments.filter(isWhole).every(({ id }) => after.has(id))) return transaction;
	new Notice("Qui la riga non si può spostare senza rovinare un commento. Usa taglia e incolla");
	return [];
}

function isWhole(comment: ParsedComment): boolean {
	const { from, to } = passageOf(comment);
	return from < to && comment.bodies.length > 0;
}

function followPaste(transaction: Transaction, edit: UserEdit, cuts: CutText[]): Filtered {
	const ids = edit.comments.map(({ id }) => id);
	const changes = edit.changes.map((change) => ({ ...change, insert: textToPaste(change.insert, ids, cuts) }));
	return followText(transaction, { ...edit, changes }, cuts);
}

function followText(transaction: Transaction, edit: UserEdit, pasted: CutText[]): readonly TransactionSpec[] {
	const follow = isLivePreview(transaction.startState) ? followVisibleEdit : followTextEdit;
	const [changes = [], ...repairs] = follow(edit, pasted);
	return [
		withChanges(transaction, changes),
		...repairs.filter((step) => step.length > 0).map((step) => ({ changes: step, sequential: true })),
	];
}

function isNearMarkup({ doc, comments, changes }: UserEdit): boolean {
	return hiddenRanges(doc, comments).some((hidden) =>
		changes.some(({ from, to }) => from <= hidden.to && to >= hidden.from),
	);
}

function isLivePreview(state: EditorState): boolean {
	return state.field(editorLivePreviewField, false) ?? false;
}

/** The original transaction, when it was fine, also carries things we do not know about. */
function withChanges(transaction: Transaction, next: Change[]): TransactionSpec {
	const isSame = applyChanges(transaction.startState.doc.toString(), next) === transaction.newDoc.toString();
	return isSame ? transaction : replaceChanges(transaction, next);
}

/** The cut of Obsidian's menu and toolbar deletes the selection without saying why. */
function isUnnamedCut(transaction: Transaction, { changes }: UserEdit): boolean {
	const selected = transaction.startState.selection.ranges.filter(({ empty }) => !empty);
	const isSelection = changes.every(
		({ from, to, insert }, index) => insert === "" && from === selected[index]?.from && to === selected[index].to,
	);
	return transaction.annotation(Transaction.userEvent) === undefined && isSelection && changes.length === selected.length;
}

/** Named like any other cut, so that pasting finds it. */
function followCut(transaction: Transaction, edit: UserEdit): Filtered {
	return [...followText(transaction, edit, []), { userEvent: "delete.cut", sequential: true }];
}

/**
 * Obsidian does not name the edits of its commands, nor do other plugins. The only
 * ones to correct are those that work on lines, and reach the hidden ones as well.
 */
function followCommand(transaction: Transaction, edit: UserEdit): Filtered {
	if (!isLivePreview(transaction.startState) || transaction.isUserEvent("set")) return transaction;
	const visible = skipHiddenLines(edit);
	return visible.length === 0 ? transaction : withChanges(transaction, visible);
}
