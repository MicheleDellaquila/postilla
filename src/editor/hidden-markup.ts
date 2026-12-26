import {
	EditorSelection,
	EditorState,
	StateField,
	type Extension,
	type Transaction,
} from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import { editorLivePreviewField } from "obsidian";
import { hiddenBodies, hiddenRanges } from "../comments/hidden-ranges";
import { commentsState } from "./comments-state";

/** Hides markers and conversations in Live Preview. Source mode shows them all. */
const hiddenMarkup = StateField.define<DecorationSet>({
	create: buildHidden,
	update: (hidden, transaction) =>
		transaction.docChanged || modeChanged(transaction) ? buildHidden(transaction.state) : hidden,
	provide: (field) => [
		EditorView.decorations.from(field),
		// The cursor crosses a hidden stretch in one step.
		EditorView.atomicRanges.of((view) => view.state.field(field, false) ?? Decoration.none),
	],
});

function buildHidden(state: EditorState): DecorationSet {
	if (!isLivePreview(state)) return Decoration.none;
	const ranges = hiddenRanges(state.doc.toString(), state.field(commentsState));
	return Decoration.set(ranges.map(({ from, to }) => Decoration.replace({}).range(from, to)));
}

function modeChanged({ startState, state }: Transaction): boolean {
	return isLivePreview(startState) !== isLivePreview(state);
}

function isLivePreview(state: EditorState): boolean {
	return state.field(editorLivePreviewField, false) ?? false;
}

/**
 * Both sides of a hidden conversation look like the end of the line above it.
 * The far side is not a place to write: text there would join the hidden block.
 */
const cursorBesideBodies = EditorState.transactionFilter.of((transaction) => {
	const { selection, startState } = transaction;
	const isPlainMove = selection?.ranges.length === 1 && selection.main.empty;
	if (!isPlainMove || transaction.docChanged || !isLivePreview(startState)) return transaction;
	const position = selection.main.head;
	const visible = visiblePosition(startState, position);
	if (visible === position) return transaction;
	return [transaction, { selection: EditorSelection.cursor(visible) }];
});

function visiblePosition(state: EditorState, position: number): number {
	const doc = state.doc.toString();
	const bodies = state.field(commentsState).flatMap((comment) => hiddenBodies(doc, comment));
	const inside = (at: number) => bodies.find(({ from, to }) => from > 0 && at > from && at <= to);
	const cameFrom = state.selection.main.head;
	let visible = position;
	for (let body = inside(visible); body; body = inside(visible)) {
		// Arrow right from the end of the line goes on to the line after the block.
		const goesOn = cameFrom === body.from && body.to < doc.length;
		visible = goesOn ? body.to + 1 : body.from;
	}
	return visible;
}

export const hiddenMarkupExtension: Extension = [hiddenMarkup, cursorBesideBodies];
