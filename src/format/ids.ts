const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const ID_LENGTH = 5;
const ANY_ID = /<!--(?:\/?c|co):([A-Za-z0-9]+)/g;

/** Unique in the note, examples written inside code included. */
export function createId(doc: string): string {
	const taken = new Set([...doc.matchAll(ANY_ID)].map((match) => match[1]));
	let id = randomId();
	while (taken.has(id)) id = randomId();
	return id;
}

function randomId(): string {
	return Array.from({ length: ID_LENGTH }, randomCharacter).join("");
}

function randomCharacter(): string {
	return ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
}
