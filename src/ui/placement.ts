/** Geometry only: every rectangle is in the same coordinate space, in px. */
export interface Rect {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

export interface Size {
	width: number;
	height: number;
}

export interface Point {
	left: number;
	top: number;
}

/** Room for the selection handle that iOS and Android draw under the text. */
const HANDLE_GAP = 20;
/** Height of the system selection menu, including its arrow. */
const SYSTEM_MENU = 60;
const EDGE = 8;

const POPUP_WIDTH = 340;
const POPUP_EDGE = 16;
const POPUP_GAP = 8;

function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(value, max));
}

/**
 * The system menu sits above the selection, or below it when there is no room above.
 * The button takes the first free spot that avoids both the text and that menu.
 */
export function placeButton(selection: Rect, bounds: Rect, size: Size): Point {
	const center = (selection.left + selection.right) / 2 - size.width / 2;
	const left = clamp(center, bounds.left + EDGE, bounds.right - EDGE - size.width);
	const lowest = bounds.bottom - EDGE - size.height;

	const menuIsBelow = selection.top - bounds.top < SYSTEM_MENU;
	const below = selection.bottom + HANDLE_GAP + (menuIsBelow ? SYSTEM_MENU : 0);
	if (below <= lowest) return { left, top: below };

	const above = selection.top - SYSTEM_MENU - EDGE - size.height;
	if (above >= bounds.top + EDGE) return { left, top: above };

	// The selection fills the pane: nothing is free, so stay reachable in the corner.
	return {
		left: bounds.right - EDGE - size.width,
		top: Math.max(bounds.top + EDGE, lowest),
	};
}

export function popupWidth(bounds: Rect): number {
	return Math.max(0, Math.min(POPUP_WIDTH, bounds.right - bounds.left - POPUP_EDGE * 2));
}

/** Below the passage, above it when it does not fit, otherwise on the roomier side. */
export function placePopup(anchor: Rect, bounds: Rect, size: Size): Point & { maxHeight: number } {
	const left = clamp(
		anchor.left,
		bounds.left + POPUP_EDGE,
		bounds.right - POPUP_EDGE - size.width,
	);
	const available = Math.max(0, bounds.bottom - bounds.top - EDGE * 2);
	const height = Math.min(size.height, available);
	const highest = bounds.top + EDGE;
	const lowest = bounds.bottom - EDGE - height;

	const below = anchor.bottom + POPUP_GAP;
	const above = anchor.top - POPUP_GAP - height;
	let top: number;
	if (below <= lowest) top = below;
	else if (above >= highest) top = above;
	else top = bounds.bottom - anchor.bottom >= anchor.top - bounds.top ? lowest : highest;

	return { left, top: clamp(top, highest, Math.max(highest, lowest)), maxHeight: available };
}
