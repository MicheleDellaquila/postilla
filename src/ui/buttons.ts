import { setIcon } from "obsidian";

interface IconButton {
	icon: string;
	/** Read by screen readers and shown as a tooltip. */
	label: string;
	onClick: () => void;
}

export function addIconButton(parent: HTMLElement, options: IconButton): void {
	const button = parent.createEl("button", {
		cls: "postilla-icon-button clickable-icon",
		attr: { type: "button", "aria-label": options.label },
	});
	setIcon(button, options.icon);
	button.addEventListener("click", options.onClick);
}
