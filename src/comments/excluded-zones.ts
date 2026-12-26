import { multilineBlocks } from "../format/blocks";
import { linesOf, type Line } from "../format/lines";
import { matchRanges } from "../format/ranges";
import type { TextRange } from "../format/types";

/** Part of a note where a marker would be visible or would break the layout. */
export interface ExcludedZone extends TextRange {
	/** Completes the sentence "you cannot comment on…" shown to the user. */
	label: string;
}

const PROPERTIES = /^---[ \t]*\n(?:[\s\S]*?\n)?(?:---|\.\.\.)[ \t]*(?=\n|$)/g;
const EMBED = /!\[\[[^\]\n]*\]\]|!\[[^\]\n]*\]\([^)\n]*\)/g;
const OUTER_PIPES = /^[ \t>]*\|?|\|?[ \t]*$/g;
const DELIMITER_CELL = /^[ \t]*:?-+:?[ \t]*$/;
const LIST_ITEM = /^[ \t]*(?:[-+*]|\d{1,9}[.)])[ \t]/;
const CODE_INDENT = /^(?: {4}| {0,3}\t)/;
const HTML_BLOCK =
	/^[ \t>]*<\/?(?:address|article|aside|blockquote|center|details|dialog|div|dl|fieldset|figure|footer|form|h[1-6]|header|hr|iframe|li|main|nav|ol|p|pre|script|section|style|summary|table|tbody|td|textarea|tfoot|th|thead|tr|ul)(?:[\s/>]|$)/i;

export function excludedZones(doc: string): ExcludedZone[] {
	const lines = linesOf(doc);
	return [
		...labelled(matchRanges(doc, PROPERTIES), "nelle proprietà"),
		...labelled(blocksOfKind(doc, "code"), "nei blocchi di codice"),
		...labelled(indentedCode(lines), "nei blocchi di codice"),
		...labelled(blocksOfKind(doc, "math"), "nelle formule"),
		...labelled(tables(lines), "nelle tabelle"),
		...labelled(htmlBlocks(lines), "nei blocchi HTML"),
		...labelled(matchRanges(doc, EMBED), "nei contenuti incorporati"),
	];
}

function labelled(ranges: TextRange[], label: string): ExcludedZone[] {
	return ranges.map(({ from, to }) => ({ from, to, label }));
}

function blocksOfKind(doc: string, kind: "code" | "math"): TextRange[] {
	return multilineBlocks(doc).filter((block) => block.kind === kind);
}

/** Indented lines after a blank one, unless they continue a list item. */
function indentedCode(lines: Line[]): TextRange[] {
	let insideList = false;
	let canStart = true;
	return lines.filter(({ text }) => {
		if (text.trim() === "") {
			canStart = true;
			return false;
		}
		const indented = CODE_INDENT.test(text);
		if (LIST_ITEM.test(text) && !(indented && !insideList)) insideList = true;
		else if (!indented && canStart) insideList = false;
		canStart = indented && canStart && !insideList;
		return canStart;
	});
}

function tables(lines: Line[]): TextRange[] {
	return lines.flatMap((line, index) => {
		const header = lines[index - 1];
		if (!isTableDelimiter(line.text) || !header?.text.includes("|")) return [];
		return [{ from: header.from, to: lastWhile(lines, index, isTableRow).to }];
	});
}

function isTableDelimiter(line: string): boolean {
	const cells = line.replace(OUTER_PIPES, "").split("|");
	return line.includes("|") && cells.every((cell) => DELIMITER_CELL.test(cell));
}

function isTableRow(line: string): boolean {
	return line.includes("|");
}

function htmlBlocks(lines: Line[]): TextRange[] {
	return lines.flatMap((line, index) =>
		HTML_BLOCK.test(line.text)
			? [{ from: line.from, to: lastWhile(lines, index, isNotBlank).to }]
			: [],
	);
}

function isNotBlank(line: string): boolean {
	return line.trim() !== "";
}

/** The last line of the run that starts at `index` and satisfies `test`. */
function lastWhile(lines: Line[], index: number, test: (line: string) => boolean): TextRange {
	let last = index;
	while (test(lines[last + 1]?.text ?? "")) last++;
	return lines[last] ?? { from: 0, to: 0 };
}
