import { StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import type { TextRange } from "../format/types";

/** Marks the passage being commented, because focus leaves the text while writing. */
export const setPendingRange = StateEffect.define<TextRange | null>();

const pendingMark = Decoration.mark({ class: "postilla-text" });

export const pendingRange = StateField.define<DecorationSet>({
	create: () => Decoration.none,
	update(marks, transaction) {
		let next = marks.map(transaction.changes);
		for (const effect of transaction.effects) {
			if (!effect.is(setPendingRange)) continue;
			next = effect.value
				? Decoration.set([pendingMark.range(effect.value.from, effect.value.to)])
				: Decoration.none;
		}
		return next;
	},
	provide: (field) => EditorView.decorations.from(field),
});

export function readPendingRange(view: EditorView): TextRange | null {
	const cursor = view.state.field(pendingRange, false)?.iter();
	return cursor?.value ? { from: cursor.from, to: cursor.to } : null;
}
