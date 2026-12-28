import { StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import type { TextRange } from "../format/types";

const pendingMark = Decoration.mark({ class: "postilla-text postilla-text-full" });

/** Marks the passage being commented, because focus leaves the text while writing. */
export const markPending = StateEffect.define<TextRange>();
export const clearPending = StateEffect.define<true>();

export const pendingPassage = StateField.define<DecorationSet>({
	create: () => Decoration.none,
	update(marks, transaction) {
		let next = marks.map(transaction.changes);
		for (const effect of transaction.effects) {
			if (effect.is(clearPending)) next = Decoration.none;
			if (effect.is(markPending)) {
				next = Decoration.set([pendingMark.range(effect.value.from, effect.value.to)]);
			}
		}
		return next;
	},
	provide: (field) => EditorView.decorations.from(field),
});

/** One range while a comment is being written, none otherwise. */
export function pendingRanges(view: EditorView): TextRange[] {
	const ranges: TextRange[] = [];
	view.state.field(pendingPassage).between(0, view.state.doc.length, (from, to) => {
		ranges.push({ from, to });
	});
	return ranges;
}
