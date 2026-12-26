import { syntaxTree } from "@codemirror/language";
import type { EditorState, Range } from "@codemirror/state";
import {
	Decoration,
	ViewPlugin,
	type DecorationSet,
	type EditorView,
	type PluginValue,
	type ViewUpdate,
} from "@codemirror/view";
import { passageTones, type TonedRange } from "../comments/passage-tones";
import { passageOf } from "../format/parse";
import { overlaps } from "../format/ranges";
import type { ParsedComment } from "../format/types";
import { commentsState } from "./comments-state";
import { highlightsIn } from "./highlights";

/** Background of the commented text on screen. */
class PassageMarks implements PluginValue {
	decorations: DecorationSet;

	constructor(view: EditorView) {
		this.decorations = buildMarks(view);
	}

	update(update: ViewUpdate): void {
		if (update.docChanged || update.viewportChanged || hasNewSyntax(update)) {
			this.decorations = buildMarks(update.view);
		}
	}
}

export const passageMarks = ViewPlugin.fromClass(PassageMarks, {
	decorations: (plugin) => plugin.decorations,
});

/** Obsidian reads long notes a piece at a time, after showing them. */
function hasNewSyntax({ startState, state }: ViewUpdate): boolean {
	return syntaxTree(startState) !== syntaxTree(state);
}

function buildMarks({ state, viewport }: EditorView): DecorationSet {
	const doc = state.doc.toString();
	const marks = state
		.field(commentsState)
		.filter((comment) => isOnText(comment) && overlaps(passageOf(comment), viewport))
		.flatMap((comment) => marksOf(state, doc, comment));
	return Decoration.set(marks, true);
}

/** Comments on lines of code stay in the note, but have no interface here. */
function isOnText(comment: ParsedComment): boolean {
	const { from, to } = passageOf(comment);
	return from < to && !comment.otherAttributes.some(({ key }) => key === "line");
}

function marksOf(state: EditorState, doc: string, comment: ParsedComment): Range<Decoration>[] {
	const passage = passageOf(comment);
	return passageTones(doc, passage, highlightsIn(state, passage)).map((range) =>
		markOf(comment, range),
	);
}

function markOf(comment: ParsedComment, { from, to, tone }: TonedRange): Range<Decoration> {
	const classes = `postilla-text postilla-text-${tone} postilla-text-${comment.status}`;
	return Decoration.mark({ class: classes }).range(from, to);
}
