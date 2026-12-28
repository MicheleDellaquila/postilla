import { expect, test } from "bun:test";
import { excludedZones } from "../src/comments/excluded-zones";
import { checkOrphans } from "../src/comments/orphans";
import { commentableRange } from "../src/comments/selection";
import { parseComments } from "../src/format/parse";

/** Notes can come from anyone, and a slow one would freeze the whole app. */
const LIMIT_MS = 250;
const SIZE = 5_000;

/** The first ones have their text, the others have to be searched. */
function conversations(count: number, linked: number): string {
	return Array.from({ length: count }, (_, id) => {
		const text = id < linked ? `<!--c:${id}-->parola${id}x<!--/c:${id}-->` : `parola${id}x`;
		return `${text}\n<!--co:${id} quote:"parola${id}x"\nx: y\n-->\n\n`;
	}).join("");
}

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
	"conversations without text": conversations(1_000, 0),
	"as many conversations as are checked": conversations(250, 225),
	spaces: `a${" ".repeat(SIZE)}b`,
};

test.each(Object.entries(NOTES))("%s does not freeze the app", (_name, note) => {
	const start = performance.now();
	parseComments(note);
	excludedZones(note);
	checkOrphans(note, new Set());
	try {
		commentableRange(note, { from: 0, to: note.length });
	} catch {
		// Refusing the selection is fine: only the time matters here.
	}
	expect(performance.now() - start).toBeLessThan(LIMIT_MS);
}, 5_000);
