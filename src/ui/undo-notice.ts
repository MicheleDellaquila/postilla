import { Notice } from "obsidian";

/** Long enough to read the message and reach the button on a tablet. */
const DURATION = 8000;

export function showUndoNotice(message: string, onUndo: () => void): void {
	const content = createFragment((fragment) => {
		fragment.createSpan({ text: message });
		const button = fragment.createEl("button", {
			cls: "postilla-undo-button",
			text: "Annulla",
			attr: { type: "button" },
		});
		button.addEventListener("click", onUndo);
	});
	new Notice(content, DURATION);
}
