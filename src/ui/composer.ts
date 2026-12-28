import type { Drafts } from "./drafts";

export interface ComposerOptions {
	label: string;
	placeholder: string;
	sendLabel: string;
	/** Text to start from when there is no draft. */
	initialText: string;
	drafts: Drafts;
	draftKey: string;
	/** Tells whether the text was saved. When it was not, it stays in the field. */
	onSend: (text: string) => boolean;
}

/** Text field with its send button. */
export class Composer {
	readonly el: HTMLElement;
	/** Left of the send button, for further actions. */
	readonly actions: HTMLElement;
	private readonly field: HTMLTextAreaElement;
	private readonly send: HTMLButtonElement;

	constructor(
		parent: HTMLElement,
		private readonly options: ComposerOptions,
	) {
		this.el = parent.createDiv({ cls: "postilla-composer" });
		this.field = this.el.createEl("textarea", {
			cls: "postilla-composer-field",
			attr: { rows: "2", placeholder: options.placeholder, "aria-label": options.label },
		});
		this.actions = this.el.createDiv({ cls: "postilla-composer-actions" });
		this.send = this.actions.createEl("button", {
			cls: "postilla-composer-send mod-cta",
			text: options.sendLabel,
			attr: { type: "button" },
		});
		this.field.value = options.drafts.read(options.draftKey, options.initialText);
		this.updateSend();
		this.listen();
	}

	private listen(): void {
		this.field.addEventListener("input", () => {
			this.options.drafts.write(this.options.draftKey, this.field.value);
			this.updateSend();
		});
		this.field.addEventListener("keydown", (event) => {
			const isSend = event.key === "Enter" && (event.metaKey || event.ctrlKey);
			if (!isSend || event.isComposing) return;
			event.preventDefault();
			this.submit();
		});
		this.send.addEventListener("click", () => this.submit());
	}

	private submit(): void {
		if (this.isEmpty() || !this.options.onSend(this.field.value)) return;
		this.options.drafts.discard(this.options.draftKey);
		this.field.value = "";
		this.updateSend();
		// The button that was tapped is now disabled, and would lose focus to the page.
		this.focus();
	}

	private updateSend(): void {
		this.send.disabled = this.isEmpty();
	}

	private isEmpty(): boolean {
		return this.field.value.trim() === "";
	}

	focus(): void {
		this.field.focus({ preventScroll: true });
		this.field.setSelectionRange(this.field.value.length, this.field.value.length);
	}
}
