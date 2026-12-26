import { multilineBlocks, type Block } from "../format/blocks";
import { lineAt } from "../format/lines";
import { contains } from "../format/ranges";

/**
 * Where a conversation block goes: after the last line before a blank one, so it
 * never splits a paragraph or a list. Code and formulas are crossed whole.
 */
export function blockEnd(doc: string, position: number): number {
	const blocks = multilineBlocks(doc);
	let end = lineAt(doc, position).to;
	while (end < doc.length) {
		const next = nextEnd(doc, blocks, end);
		if (next === end) return end;
		end = next;
	}
	return end;
}

function nextEnd(doc: string, blocks: Block[], end: number): number {
	const line = lineAt(doc, end + 1);
	if (line.text.trim() === "") return end;
	const block = blocks.find((candidate) => contains(candidate, line.from));
	if (!block) return line.to;
	// Code left open runs to the end of the note, so the block stays before it.
	return block.closed ? block.to : end;
}
