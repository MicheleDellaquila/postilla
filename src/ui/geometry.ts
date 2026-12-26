import type { EditorView } from "@codemirror/view";
import type { Rect } from "./placement";

export interface TextRange {
	from: number;
	to: number;
}

/** The part of the note that is really visible: no keyboard, no mobile toolbar. */
export function visibleBounds(view: EditorView): Rect {
	const pane = view.scrollDOM.getBoundingClientRect();
	const doc = view.dom.ownerDocument;
	const viewport = doc.defaultView?.visualViewport;
	const bounds: Rect = {
		left: pane.left,
		top: pane.top,
		right: pane.right,
		bottom: pane.bottom,
	};
	if (viewport) {
		bounds.top = Math.max(bounds.top, viewport.offsetTop);
		bounds.bottom = Math.min(bounds.bottom, viewport.offsetTop + viewport.height);
	}
	const toolbar = doc.querySelector(".mobile-toolbar")?.getBoundingClientRect();
	if (toolbar && toolbar.height > 0 && toolbar.top > bounds.top) {
		bounds.bottom = Math.min(bounds.bottom, toolbar.top);
	}
	return bounds;
}

/** Screen rectangle of a passage. Only the drawn part counts in long selections. */
export function rangeRect(view: EditorView, range: TextRange): Rect | null {
	const from = Math.max(range.from, view.viewport.from);
	const to = Math.min(range.to, view.viewport.to);
	if (from > to) return null;
	const start = view.coordsAtPos(from, 1);
	const end = view.coordsAtPos(to, -1);
	if (!start || !end) return null;
	const oneLine = end.top < start.bottom;
	const content = view.contentDOM.getBoundingClientRect();
	return {
		left: oneLine ? start.left : content.left,
		right: oneLine ? end.right : content.right,
		top: start.top,
		bottom: end.bottom,
	};
}

/** Converts a screen point into the coordinates of an element placed inside the editor. */
export function toEditorSpace(view: EditorView, point: { left: number; top: number }) {
	const origin = view.dom.getBoundingClientRect();
	return { left: point.left - origin.left, top: point.top - origin.top };
}
