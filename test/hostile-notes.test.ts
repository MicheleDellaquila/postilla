import { expect, test } from "bun:test";
import { excludedZones } from "../src/comments/excluded-zones";
import { commentableRange } from "../src/comments/selection";
import { parseComments } from "../src/format/parse";

/** Notes can come from anyone, and a slow one would freeze the whole app. */
const LIMIT_MS = 250;
const SIZE = 5_000;

const NOTES = {
	"rule made of dashes": "- ".repeat(SIZE) + "x",
	"nested quotes": ">   ".repeat(SIZE) + "x",
	"numbered bullets": "1. ".repeat(SIZE) + "x",
	"broken table row": `a|b\n${"- ".repeat(SIZE)}|x`,
	"wide table row": `a|b\n${"|-".repeat(SIZE)}x`,
	"conversations never closed": "<!--co:a ".repeat(SIZE),
	"conversations never closed, one per line": "<!--co:a\n".repeat(SIZE),
	"comments never closed": "<!--\n".repeat(SIZE),
	"long header": `<!--co:a ${"a".repeat(SIZE)}\n-->`,
	"open brackets in a message": `<!--co:a s\n${" (".repeat(SIZE)}\n-->`,
	backticks: "`".repeat(SIZE),
	brackets: "[".repeat(SIZE),
	spaces: `a${" ".repeat(SIZE)}b`,
};

test.each(Object.entries(NOTES))("%s does not freeze the app", (_name, note) => {
	const start = performance.now();
	parseComments(note);
	excludedZones(note);
	try {
		commentableRange(note, { from: 0, to: note.length });
	} catch {
		// Refusing the selection is fine: only the time matters here.
	}
	expect(performance.now() - start).toBeLessThan(LIMIT_MS);
}, 5_000);
