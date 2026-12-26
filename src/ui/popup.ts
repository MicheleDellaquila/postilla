import type { EditorView } from "@codemirror/view";
import { Scope, setIcon, type App } from "obsidian";
import type { TextRange } from "../format/types";
import { rangeRect, toEditorSpace, visibleBounds } from "./geometry";
import { placePopup, popupWidth, type Rect } from "./placement";

interface PopupOptions {
	app: App;
	view: EditorView;
	/** Read on every move, because the passage shifts when the note changes. */
	range: () => TextRange | null;
	onSend: (text: string) => void;
	/** `refocus` is false when the user has already tapped somewhere else. */
	onClose: (refocus: boolean) => void;
}

/** Panel anchored to a passage, with a field to write in. */
export class Popup {
	private readonly el: HTMLElement;
	private readonly field: HTMLTextAreaElement;
	private readonly send: HTMLButtonElement;
	private readonly scope = new Scope();
	private readonly resize: ResizeObserver;
	private readonly doc: Document;
	private scoped = false;
	private lastAnchor: Rect | null = null;

	constructor(private readonly options: PopupOptions) {
		const { view } = options;
		this.doc = view.dom.ownerDocument;
		this.el = view.dom.createDiv({
			cls: "postilla-popup",
			attr: { role: "dialog", "aria-label": "Aggiungi commento" },
		});

		const header = this.el.createDiv({ cls: "postilla-popup-header" });
		header.createSpan({ cls: "postilla-popup-title", text: "Nuovo commento" });
		const close = header.createEl("button", {
			cls: "postilla-popup-close clickable-icon",
			attr: { type: "button", "aria-label": "Chiudi" },
		});
		setIcon(close, "x");
		close.addEventListener("click", () => options.onClose(true));

		this.field = this.el.createEl("textarea", {
			cls: "postilla-popup-field",
			attr: { rows: "3", placeholder: "Scrivi una domanda o una nota", "aria-label": "Commento" },
		});
		const footer = this.el.createDiv({ cls: "postilla-popup-footer" });
		this.send = footer.createEl("button", {
			cls: "postilla-popup-send mod-cta",
			text: "Invia",
			attr: { type: "button" },
		});
		this.send.disabled = true;
		this.field.addEventListener("input", () => {
			this.send.disabled = this.field.value.trim() === "";
		});
		this.send.addEventListener("click", () => this.submit());

		// Obsidian's shortcuts must not reach the note while the popup has focus.
		this.scope.register([], "Escape", () => {
			options.onClose(true);
			return false;
		});
		this.scope.register(["Mod"], "Enter", () => {
			this.submit();
			return false;
		});
		this.el.addEventListener("focusin", () => this.setScope(true));
		this.el.addEventListener("focusout", () => this.setScope(false));

		this.doc.addEventListener("pointerdown", this.onPointerDown, true);
		this.doc.defaultView?.visualViewport?.addEventListener("resize", this.onViewportResize);
		this.resize = new ResizeObserver(() => this.position());
		this.resize.observe(this.el);
		this.resize.observe(view.scrollDOM);

		this.position();
		this.field.focus({ preventScroll: true });
	}

	position(): void {
		const { view, range } = this.options;
		view.requestMeasure({
			key: this,
			read: () => {
				const current = range();
				const rect = current && rangeRect(view, current);
				if (rect) this.lastAnchor = rect;
				if (!this.lastAnchor) return null;
				const bounds = visibleBounds(view);
				const width = popupWidth(bounds);
				const height = this.el.offsetHeight;
				const place = placePopup(this.lastAnchor, bounds, { width, height });
				return { ...toEditorSpace(view, place), width, maxHeight: place.maxHeight };
			},
			write: (place) => {
				if (!place) return;
				this.el.setCssStyles({
					left: `${place.left}px`,
					top: `${place.top}px`,
					width: `${place.width}px`,
					maxHeight: `${place.maxHeight}px`,
				});
			},
		});
	}

	destroy(): void {
		this.setScope(false);
		this.resize.disconnect();
		this.doc.removeEventListener("pointerdown", this.onPointerDown, true);
		this.doc.defaultView?.visualViewport?.removeEventListener("resize", this.onViewportResize);
		this.el.remove();
	}

	private submit(): void {
		const text = this.field.value.trim();
		if (text) this.options.onSend(text);
	}

	private setScope(active: boolean): void {
		if (active === this.scoped) return;
		this.scoped = active;
		if (active) this.options.app.keymap.pushScope(this.scope);
		else this.options.app.keymap.popScope(this.scope);
	}

	private readonly onPointerDown = (event: PointerEvent): void => {
		if (!event.composedPath().includes(this.el)) this.options.onClose(false);
	};

	private readonly onViewportResize = (): void => this.position();
}
