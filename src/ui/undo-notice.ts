import { Notice } from "obsidian";

/** Long enough to read the message and reach the button on a tablet. */
export const BRIEF = 8000;
/** For what the user did not ask for, and may not be looking at. */
export const UNTIL_TAPPED = 0;

export interface UndoNotice {
	message: string;
	/** Milliseconds on screen. */
	duration: number;
}

export function showUndoNotice({ message, duration }: UndoNotice, onUndo: () => void): void {
	const content = createFragment((fragment) => {
		const row = fragment.createDiv({ cls: "postilla-undo-notice" });
		row.createSpan({ text: message });
		const button = row.createEl("button", {
			cls: "postilla-undo-button",
			text: "Annulla",
			attr: { type: "button" },
		});
		button.addEventListener("click", onUndo);
	});
	new Notice(content, duration);
}
