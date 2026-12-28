import type { EditorView } from "@codemirror/view";
import { setIcon } from "obsidian";
import type { TextRange } from "../format/types";
import { rangeRects, toEditorSpace, visibleBounds } from "./geometry";
import { placeButton, type Point } from "./placement";

/** The selection changes continuously while its handles are dragged. */
const SETTLE_MS = 250;
const NO_RANGE: TextRange = { from: 0, to: 0 };

/** Touch button shown next to a selection. */
export class AddButton {
	private readonly el: HTMLButtonElement;
	private timer = 0;
	private range = NO_RANGE;
	/** While the finger is down the system may drop the selection: the button stays. */
	private isPressed = false;

	constructor(
		private readonly view: EditorView,
		private readonly onPress: (range: TextRange) => void,
	) {
		this.el = createButton(view.dom);
		this.listen();
		this.hide();
	}

	private listen(): void {
		this.el.addEventListener("pointerdown", () => (this.isPressed = true));
		this.el.addEventListener("pointercancel", () => {
			this.isPressed = false;
			this.followSelection();
		});
		// Keeps focus, and so the selection, in the note.
		this.el.addEventListener("mousedown", (event) => event.preventDefault());
		// The popup opens inside the tap itself: iOS shows the keyboard only then.
		this.el.addEventListener("click", () => this.press());
	}

	private press(): void {
		const range = this.range;
		this.isPressed = false;
		this.hide();
		if (range.from < range.to) this.onPress(range);
	}

	followSelection(): void {
		if (this.isPressed) return;
		const { from, to, empty } = this.view.state.selection.main;
		this.hide();
		if (empty) return;
		this.timer = window.setTimeout(() => {
			this.range = { from, to };
			this.position();
		}, SETTLE_MS);
	}

	/** Follows scrolling without waiting for the selection to settle again. */
	position(): void {
		this.view.requestMeasure<Point[]>({
			key: this,
			read: () => this.measure(),
			write: ([point]) => {
				this.el.toggle(point !== undefined);
				if (point) this.el.setCssStyles({ left: `${point.left}px`, top: `${point.top}px` });
			},
		});
	}

	private measure(): Point[] {
		if (this.range.from === this.range.to) return [];
		this.el.show();
		const bounds = visibleBounds(this.view);
		const size = { width: this.el.offsetWidth, height: this.el.offsetHeight };
		return rangeRects(this.view, this.range)
			.filter((rect) => rect.bottom >= bounds.top && rect.top <= bounds.bottom)
			.map((rect) => toEditorSpace(this.view, placeButton(rect, bounds, size)));
	}

	hide(): void {
		window.clearTimeout(this.timer);
		this.range = NO_RANGE;
		this.el.hide();
	}

	destroy(): void {
		this.hide();
		this.el.remove();
	}
}

function createButton(parent: HTMLElement): HTMLButtonElement {
	const button = parent.createEl("button", {
		cls: "postilla-add-button",
		attr: { type: "button", tabindex: "-1" },
	});
	setIcon(button.createSpan({ cls: "postilla-add-button-icon" }), "message-square-plus");
	button.createSpan({ text: "Aggiungi commento" });
	return button;
}
