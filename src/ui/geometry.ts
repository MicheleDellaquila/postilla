import type { EditorView } from "@codemirror/view";
import type { TextRange } from "../format/types";
import type { Point, Rect } from "./placement";

/** The part of the note that is really visible: no keyboard, no mobile toolbar. */
export function visibleBounds(view: EditorView): Rect {
	const pane = view.scrollDOM.getBoundingClientRect();
	const viewport = viewportBounds(view);
	const top = Math.max(pane.top, viewport.top);
	const bottom = Math.min(pane.bottom, viewport.bottom, toolbarTop(view, top));
	return { left: pane.left, right: pane.right, top, bottom };
}

function viewportBounds(view: EditorView): { top: number; bottom: number } {
	const viewport = view.dom.ownerDocument.defaultView?.visualViewport;
	if (!viewport) return { top: -Infinity, bottom: Infinity };
	return { top: viewport.offsetTop, bottom: viewport.offsetTop + viewport.height };
}

function toolbarTop(view: EditorView, paneTop: number): number {
	const toolbar = view.dom.ownerDocument.querySelector(".mobile-toolbar");
	const rect = toolbar?.getBoundingClientRect();
	const isShown = rect !== undefined && rect.height > 0 && rect.top > paneTop;
	return isShown ? rect.top : Infinity;
}

/** Screen rectangle of a passage: none when no part of it is drawn. */
export function rangeRects(view: EditorView, range: TextRange): Rect[] {
	const from = Math.max(range.from, view.viewport.from);
	const to = Math.min(range.to, view.viewport.to);
	const start = from <= to ? view.coordsAtPos(from, 1) : undefined;
	const end = from <= to ? view.coordsAtPos(to, -1) : undefined;
	if (!start || !end) return [];
	const isOneLine = end.top < start.bottom;
	const { left, right } = isOneLine
		? { left: start.left, right: end.right }
		: view.contentDOM.getBoundingClientRect();
	return [{ left, right, top: start.top, bottom: end.bottom }];
}

/** Converts a screen point into the coordinates of an element placed inside the editor. */
export function toEditorSpace(view: EditorView, point: Point): Point {
	const origin = view.dom.getBoundingClientRect();
	return { left: point.left - origin.left, top: point.top - origin.top };
}
