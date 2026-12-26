import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import { overlaps } from "../format/ranges";
import type { TextRange } from "../format/types";

/**
 * Highlights as Obsidian itself reads them. Its rules are not those of plain
 * `==text==`: a space before the closing `==` can extend one to the whole
 * paragraph, and a rule written here would colour something else.
 */
export function highlightsIn(state: EditorState, range: TextRange): TextRange[] {
	const highlights: TextRange[] = [];
	syntaxTree(state).iterate({
		...range,
		enter: ({ name, from, to }) => {
			const isHighlight = name.split("_").includes("highlight");
			if (isHighlight && overlaps({ from, to }, range)) highlights.push({ from, to });
		},
	});
	return highlights;
}
