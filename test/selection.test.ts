import { describe, expect, test } from "bun:test";
import { commentableRange } from "../src/comments/selection";
import { comment, rangeOf } from "./helpers";

function chosen(doc: string, selected = doc): string {
	const { from, to } = commentableRange(doc, rangeOf(doc, selected));
	return doc.slice(from, to);
}

describe("both ends land on text", () => {
	test.each([
		["- Voce\n", "- Voce\n", "Voce"],
		["- [ ] Attività\n", "- [ ] Attività", "Attività"],
		["> 1. Citazione\n", "> 1. Citazione\n", "Citazione"],
		["## Titolo\n\nTesto", "## Titolo\n\n", "Titolo"],
		["Una parola qui", " parola ", "parola"],
		["Primo\n\n- Secondo", "Primo\n\n- ", "Primo"],
		["Uno\n\n---\n\nDue", "Uno\n\n---\n", "Uno"],
		["Frase con id ^abc-1\n", "Frase con id ^abc-1", "Frase con id"],
	])("%j, selecting %j", (doc, selected, expected) => {
		expect(chosen(doc, selected)).toBe(expected);
	});
});

describe("tokens stay whole", () => {
	test.each([
		["Usa `git status` ora", "status", "`git status`"],
		["Vedi [[Nota lunga|alias]] qui", "alias", "[[Nota lunga|alias]]"],
		["Vedi [il sito](https://a.it/b) qui", "il sito", "il sito"],
		["Vedi [il sito](https://a.it/b) qui", "sito](https", "[il sito](https://a.it/b)"],
		["Vale $a + b$ sempre", "+ b", "$a + b$"],
		["Costa 5$ oppure 10$ oggi", "oppure", "oppure"],
	])("%j, selecting %j", (doc, selected, expected) => {
		expect(chosen(doc, selected)).toBe(expected);
	});
});

describe("refused selections", () => {
	test.each([
		["- \n", "- \n", "Seleziona il testo"],
		["---\n", "---", "Seleziona il testo"],
		["```\ncodice\n```", "codice", "blocchi di codice"],
		["Testo\n\n    rientrato\n", "rientrato", "blocchi di codice"],
		["| a | b |\n|---|---|\n| c | d |\n", "c", "tabelle"],
		["a | b\n--|--\nc | d\n", "d", "tabelle"],
		["---\ntags: x\n---\nTesto", "tags", "proprietà"],
		["Ecco ![[foto.png]] qui", "foto", "contenuti incorporati"],
		["Prima\n\n```\nx\n```\n\nDopo", "Prima\n\n```\nx\n```\n\nDopo", "blocchi di codice"],
		["$$\nx\n$$", "x", "formule"],
		["<div>\nx\n</div>", "x", "blocchi HTML"],
	])("%j, selecting %j", (doc, selected, message) => {
		expect(() => chosen(doc, selected)).toThrow(message);
	});

	test("indented text inside a list is not code", () => {
		expect(chosen("- Voce\n\n    continua\n", "continua")).toBe("continua");
	});
});

describe("text already commented (RF-6)", () => {
	const doc = comment("uno due tre quattro", "due tre");

	test.each(["uno", "quattro"])("allows %j beside it", (word) => {
		expect(chosen(doc, word)).toBe(word);
	});

	test("refuses any shared character, resolved comments included", () => {
		const resolved = doc.replace("status:open", "status:resolved");
		for (const note of [doc, resolved]) {
			for (const word of ["due", "re"]) {
				expect(() => chosen(note, word)).toThrow("Questo testo ha già un commento");
			}
			expect(() => commentableRange(note, { from: 0, to: note.indexOf("\n") })).toThrow("già");
		}
	});

	test("allows passages that touch without sharing characters", () => {
		const touching = comment("unodue", "uno");
		expect(chosen(touching, "due")).toBe("due");
		const { from } = rangeOf(touching, "<!--/c:");
		expect(commentableRange(touching, { from, to: touching.indexOf("due") + 3 }).from).toBe(
			touching.indexOf("due"),
		);
	});
});
