import { parseComments, passageOf } from "../format/parse";
import { byPosition } from "../format/ranges";
import type { ParsedComment } from "../format/types";
import { applyChanges, type Change } from "./changes";
import { CommentError } from "./errors";
import { markersAround } from "./insertions";
import { hasSameLetters, hasWholeWords, placesOf } from "./quote-search";
import { readableText, type ReadableText } from "./readable-text";
import { removalOf } from "./removal";
import { commentableRange } from "./selection";

/** What to do with the conversations that no longer have a text. */
export interface OrphanReport {
	/** Changes that link comments again, each step after the previous one. */
	links: Change[][];
	/** Comments whose text is gone. */
	lost: ParsedComment[];
	/** Comments to leave as they are, because it is not clear where they go. */
	unsure: ParsedComment[];
}

/** With more than this something went wrong: deleting in bulk would make it worse. */
const MAX_ORPHANS = 25;
/** Each search reads the whole note again: past this the app would freeze. */
const MAX_COMMENTS = 250;

export function checkOrphans(doc: string, ignoredIds: Set<string>): OrphanReport {
	const comments = parseComments(doc);
	const orphans = comments.filter((comment) => isOrphan(doc, comment) && !ignoredIds.has(comment.id));
	if (orphans.length > MAX_ORPHANS || comments.length > MAX_COMMENTS) return { links: [], lost: [], unsure: orphans };
	return decide(doc, orphans);
}

/** Comments on lines of code have no markers by design, so they are not orphans. */
function isOrphan(doc: string, comment: ParsedComment): boolean {
	const isOnCode = comment.otherAttributes.some(({ key }) => key === "line");
	return comment.bodies.length > 0 && !isOnCode && textOf(doc, comment) === "";
}

function textOf(doc: string, comment: ParsedComment): string {
	const { from, to } = passageOf(comment);
	return readableText(doc.slice(from, to)).text.trim();
}

/** Each link changes the note, so the next comment is searched in the result. */
function decide(doc: string, orphans: ParsedComment[]): OrphanReport {
	const report: OrphanReport = { links: [], lost: [], unsure: [] };
	let current = doc;
	let text = readableText(doc);
	for (const orphan of orphans) {
		const steps = linkSteps(current, text, orphan);
		if (steps.length > 0) {
			report.links.push(...steps);
			current = steps.reduce(applyChanges, current);
			text = readableText(current);
		} else if (isGone(text, orphan)) report.lost.push(orphan);
		else report.unsure.push(orphan);
	}
	return report;
}

/** None unless the text is in one place only, and that place can have a comment. */
function linkSteps(doc: string, text: ReadableText, orphan: ParsedComment): Change[][] {
	const quote = quoteOf(orphan);
	if (quote === "" || placesOf(text, quote).length !== 1 || !hasWholeWords(text, quote)) return [];
	const cleaning = leftMarkers(doc, orphan);
	const cleaned = applyChanges(doc, cleaning);
	const steps = [cleaning, markersOn(cleaned, quote, orphan.id)];
	return isLinked(steps.reduce(applyChanges, doc), orphan) ? steps : [];
}

function quoteOf({ quote }: ParsedComment): string {
	return readableText(quote).text.trim();
}

function leftMarkers(doc: string, { id, bodies }: ParsedComment): Change[] {
	return removalOf(doc, id).filter(({ to }) => !bodies.some((body) => body.to === to));
}

function markersOn(doc: string, quote: string, id: string): Change[] {
	try {
		return placesOf(readableText(doc), quote).flatMap((place) =>
			markersAround(doc, commentableRange(doc, place), id),
		);
	} catch (error) {
		if (error instanceof CommentError) return [];
		throw error;
	}
}

/** Reads the result back before it is written: when in doubt, nothing changes. */
function isLinked(doc: string, orphan: ParsedComment): boolean {
	return parseComments(doc).some(({ id, ...comment }) => {
		return id === orphan.id && textOf(doc, { id, ...comment }) === quoteOf(orphan);
	});
}

function isGone(text: ReadableText, orphan: ParsedComment): boolean {
	const quote = quoteOf(orphan);
	return quote !== "" && placesOf(text, quote).length === 0 && !hasSameLetters(text, quote);
}

export function removeComments(doc: string, comments: ParsedComment[]): Change[] {
	return comments.flatMap(({ id }) => removalOf(doc, id)).sort(byPosition);
}
