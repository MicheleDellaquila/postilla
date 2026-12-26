import type { EditorView } from "@codemirror/view";
import { setIcon } from "obsidian";
import type { TextRange } from "../format/types";
import { rangeRect, toEditorSpace, visibleBounds } from "./geometry";
import { placeButton, type Point } from "./placement";

/** The selection changes continuously while its handles are dragged. */
const SETTLE_MS = 250;

/** Touch button shown next to a selection. */
export class AddButton {
	private readonly el: HTMLButtonElement;
	private timer: number | null = null;
	private range: TextRange | null = null;
	/** Range read when the finger goes down, before the system can drop the selection. */
	private pressed: TextRange | null = null;

	constructor(
		private readonly view: EditorView,
		onPress: (range: TextRange) => void,
	) {
		this.el = view.dom.createEl("button", {
			cls: "postilla-add-button",
			attr: { type: "button", tabindex: "-1" },
		});
		setIcon(this.el.createSpan({ cls: "postilla-add-button-icon" }), "message-square-plus");
		this.el.createSpan({ text: "Aggiungi commento" });
		this.el.hide();

		this.el.addEventListener("pointerdown", () => {
			this.pressed = this.range;
		});
		this.el.addEventListener("pointercancel", () => {
			this.pressed = null;
			this.update();
		});
		// Keeps focus, and so the selection, in the note.
		this.el.addEventListener("mousedown", (event) => event.preventDefault());
		// The popup opens inside the tap itself: iOS shows the keyboard only then.
		this.el.addEventListener("click", () => {
			const range = this.pressed ?? this.range;
			this.pressed = null;
			this.hide();
			if (range) onPress(range);
		});
	}

	/** Follows the current selection. */
	update(): void {
		if (this.pressed) return;
		const { from, to, empty } = this.view.state.selection.main;
		this.hide();
		if (empty) return;
		this.timer = window.setTimeout(() => {
			this.timer = null;
			this.range = { from, to };
			this.position();
		}, SETTLE_MS);
	}

	/** Follows scrolling without waiting for the selection to settle again. */
	position(): void {
		this.view.requestMeasure<Point | null>({
			key: this,
			read: () => {
				if (!this.range) return null;
				this.el.show();
				const rect = rangeRect(this.view, this.range);
				const bounds = visibleBounds(this.view);
				if (!rect || rect.bottom < bounds.top || rect.top > bounds.bottom) return null;
				const size = { width: this.el.offsetWidth, height: this.el.offsetHeight };
				return toEditorSpace(this.view, placeButton(rect, bounds, size));
			},
			write: (point) => {
				if (!point) {
					this.el.hide();
					return;
				}
				this.el.setCssStyles({ left: `${point.left}px`, top: `${point.top}px` });
			},
		});
	}

	hide(): void {
		if (this.timer !== null) window.clearTimeout(this.timer);
		this.timer = null;
		this.range = null;
		this.el.hide();
	}

	destroy(): void {
		this.hide();
		this.el.remove();
	}
}
