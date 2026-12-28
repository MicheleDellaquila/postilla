import type { ParsedComment, ThreadEntry } from "../format/types";
import { addIconButton } from "./buttons";
import { authorName, readableDate } from "./signature";

export interface EntryActions {
	onEdit: (index: number) => void;
	onDelete: (index: number) => void;
}

/** Draws the messages of a conversation and returns one element for each. */
export function renderThread(
	parent: HTMLElement,
	comment: ParsedComment,
	actions: EntryActions,
): HTMLElement[] {
	parent.empty();
	return comment.thread.map((entry, index) => {
		const el = parent.createDiv({ cls: "postilla-entry" });
		const bar = renderSignature(el, index === 0 ? withDate(entry, comment.createdAt) : entry);
		addEntryButtons(bar, index, actions);
		renderText(el, entry.text);
		return el;
	});
}

function addEntryButtons(bar: HTMLElement, index: number, actions: EntryActions): void {
	const name = index === 0 ? "commento" : "risposta";
	addIconButton(bar, {
		icon: "pencil",
		label: `Modifica ${name}`,
		onClick: () => actions.onEdit(index),
	});
	addIconButton(bar, {
		icon: "trash-2",
		label: `Elimina ${name}`,
		onClick: () => actions.onDelete(index),
	});
}

/** Document Comments may write the first date only at the top of the conversation. */
function withDate(entry: ThreadEntry, createdAt: string): ThreadEntry {
	return { ...entry, timestamp: entry.timestamp || createdAt };
}

function renderSignature(parent: HTMLElement, entry: ThreadEntry): HTMLElement {
	const bar = parent.createDiv({ cls: "postilla-entry-bar" });
	const signature = bar.createDiv({ cls: "postilla-entry-signature" });
	signature.createSpan({ cls: "postilla-entry-author", text: authorName(entry) });
	signature.createSpan({ cls: "postilla-entry-date", text: readableDate(entry.timestamp) });
	return bar;
}

/** Notes can come from anyone: messages are always plain text, never HTML. */
function renderText(parent: HTMLElement, text: string): void {
	parent.createDiv({ cls: "postilla-entry-text", text });
}
