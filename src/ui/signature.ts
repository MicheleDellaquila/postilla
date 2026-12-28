import type { ThreadEntry } from "../format/types";

/** Default author of Document Comments, which stands for whoever is writing. */
const SELF = "me";

export function authorName(entry: ThreadEntry): string {
	if (entry.author === SELF) return "Tu";
	return entry.author === "" ? "Autore sconosciuto" : entry.author;
}

/** The stored text is shown as it is when it is not a date. */
export function readableDate(timestamp: string): string {
	const date = new Date(timestamp);
	if (Number.isNaN(date.getTime())) return timestamp;
	return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
		date,
	);
}
