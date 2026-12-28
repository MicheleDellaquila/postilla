import type { EditorView } from "@codemirror/view";
import { Scope, type App } from "obsidian";
import type { TextRange } from "../format/types";
import { addIconButton } from "./buttons";
import { rangeRects, toEditorSpace, visibleBounds } from "./geometry";
import { placePopup, popupWidth, type Rect } from "./placement";

export interface PopupOptions {
	app: App;
	view: EditorView;
	/** Read on every move, because the passage shifts when the note changes. */
	anchors: () => TextRange[];
	/** Closed with Esc or the button: focus goes back to the note. */
	onClose: () => void;
	/** Closed by tapping elsewhere: focus stays where the user put it. */
	onDismiss: () => void;
}

interface Box {
	left: number;
	top: number;
	width: number;
	maxHeight: number;
}

/** Empty panel anchored to a passage. Its content belongs to whoever opens it. */
export class Popup {
	/** Buttons and title, before the close button. */
	readonly header: HTMLElement;
	readonly body: HTMLElement;
	private readonly el: HTMLElement;
	private readonly resize: ResizeObserver;
	private readonly doc: Document;
	/** Without a parent it keeps Obsidian's shortcuts away from the note. */
	private readonly scope = new Scope();
	private isScoped = false;
	/** Kept for when the passage scrolls out of the drawn part of the note. */
	private lastAnchor: Rect[] = [];

	constructor(private readonly options: PopupOptions) {
		this.doc = options.view.dom.ownerDocument;
		this.el = options.view.dom.createDiv({ cls: "postilla-popup", attr: { role: "dialog", tabindex: "-1" } });
		const bar = this.el.createDiv({ cls: "postilla-popup-bar" });
		this.header = bar.createDiv({ cls: "postilla-popup-header" });
		addIconButton(bar, { icon: "x", label: "Chiudi", onClick: options.onClose });
		this.body = this.el.createDiv({ cls: "postilla-popup-body" });
		this.resize = new ResizeObserver(() => this.position());
		this.listen();
		this.position();
	}

	private listen(): void {
		this.el.addEventListener("focusin", () => this.enterScope());
		this.el.addEventListener("focusout", () => this.leaveScope());
		// The editor contains the popup, so this covers both while either has focus.
		this.options.view.dom.addEventListener("keydown", this.onKeyDown, true);
		this.doc.addEventListener("pointerdown", this.onPointerDown, true);
		this.doc.defaultView?.visualViewport?.addEventListener("resize", this.position);
		this.resize.observe(this.el);
		this.resize.observe(this.options.view.scrollDOM);
	}

	setTitle(title: string): void {
		this.el.setAttribute("aria-label", title);
	}

	/**
	 * Draws again without losing focus when the focused button is replaced. It goes
	 * to the panel and not to a field, which would raise the keyboard on a tablet.
	 */
	redraw(draw: () => void): void {
		const hadFocus = this.hasFocus();
		draw();
		if (hadFocus && !this.hasFocus()) this.el.focus({ preventScroll: true });
	}

	private hasFocus(): boolean {
		return this.el.contains(this.doc.activeElement);
	}

	readonly position = (): void => {
		this.options.view.requestMeasure<Box[]>({
			key: this,
			read: () => this.measure(),
			write: ([box]) => {
				if (!box) return;
				this.el.setCssStyles({
					left: `${box.left}px`,
					top: `${box.top}px`,
					width: `${box.width}px`,
					maxHeight: `${box.maxHeight}px`,
				});
			},
		});
	};

	private measure(): Box[] {
		const { view, anchors } = this.options;
		const drawn = anchors().flatMap((range) => rangeRects(view, range));
		if (drawn.length > 0) this.lastAnchor = drawn;
		const bounds = visibleBounds(view);
		const width = popupWidth(bounds);
		return this.lastAnchor.slice(0, 1).map((anchor) => {
			const place = placePopup(anchor, bounds, { width, height: this.el.offsetHeight });
			return { ...toEditorSpace(view, place), width, maxHeight: place.maxHeight };
		});
	}

	destroy(): void {
		this.leaveScope();
		this.resize.disconnect();
		this.options.view.dom.removeEventListener("keydown", this.onKeyDown, true);
		this.doc.removeEventListener("pointerdown", this.onPointerDown, true);
		this.doc.defaultView?.visualViewport?.removeEventListener("resize", this.position);
		this.el.remove();
	}

	private enterScope(): void {
		if (this.isScoped) return;
		this.isScoped = true;
		this.options.app.keymap.pushScope(this.scope);
	}

	private leaveScope(): void {
		if (!this.isScoped) return;
		this.isScoped = false;
		this.options.app.keymap.popScope(this.scope);
	}

	private readonly onKeyDown = (event: KeyboardEvent): void => {
		if (event.isComposing) return;
		if (event.key === "Tab" && this.hasFocus()) this.keepFocusInside(event);
		if (event.key !== "Escape") return;
		event.preventDefault();
		event.stopPropagation();
		this.options.onClose();
	};

	/** Past the last control focus would reach the note, and the next Tab would write in it. */
	private keepFocusInside(event: KeyboardEvent): void {
		const controls = [...this.el.querySelectorAll<HTMLElement>("button:not(:disabled), textarea")];
		const ends = event.shiftKey ? [controls.at(0), this.el] : [controls.at(-1)];
		if (!ends.some((end) => end === this.doc.activeElement)) return;
		event.preventDefault();
		controls.at(event.shiftKey ? -1 : 0)?.focus();
	}

	private readonly onPointerDown = (event: PointerEvent): void => {
		if (!event.composedPath().includes(this.el)) this.options.onDismiss();
	};
}
