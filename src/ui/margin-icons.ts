import type { EditorView } from "@codemirror/view";
import { setIcon } from "obsidian";
import { passageOf } from "../format/parse";
import type { ParsedComment } from "../format/types";
import { iconRows, type IconAnchor, type IconRow } from "./icon-rows";

/** Below this the icon would cover the text, so the note gets the missing space. */
const MIN_MARGIN = 28;
const MAX_WIDTH = 44;
const MARGIN_ATTRIBUTE = "data-postilla-margin";

interface Layout {
	left: number;
	width: number;
	missingMargin: number;
	rows: IconRow[];
}

/** Icons in the right margin. They live in the scrolling area, so they follow the text. */
export class MarginIcons {
	private readonly layer: HTMLElement;
	/** What is drawn now, to leave the page alone when nothing moved. */
	private drawn = "";

	constructor(
		private readonly view: EditorView,
		private readonly comments: () => ParsedComment[],
		private readonly onOpen: (ids: string[]) => void,
	) {
		this.layer = view.scrollDOM.createDiv({ cls: "postilla-icons" });
		this.update();
	}

	update(): void {
		this.view.requestMeasure<Layout>({
			key: this,
			read: () => this.measure(),
			write: (layout) => this.draw(layout),
		});
	}

	private measure(): Layout {
		const comments = this.comments();
		const pane = this.view.scrollDOM.getBoundingClientRect();
		const paneRight = pane.left + this.view.scrollDOM.clientWidth;
		const textRight = this.view.contentDOM.getBoundingClientRect().right;
		const margin = Math.max(0, paneRight - textRight);
		const missingMargin = comments.length === 0 ? 0 : Math.max(0, MIN_MARGIN - margin);
		const anchors = comments.flatMap((comment) => this.anchorOf(comment, pane.top));
		return {
			left: textRight - missingMargin - pane.left + this.view.scrollDOM.scrollLeft,
			width: Math.min(MAX_WIDTH, margin + missingMargin),
			missingMargin,
			rows: iconRows(anchors),
		};
	}

	/** Lines far from the screen are not drawn, and have no position yet. */
	private anchorOf(comment: ParsedComment, paneTop: number): IconAnchor[] {
		const { from } = passageOf(comment);
		const { viewport, scrollDOM } = this.view;
		if (from < viewport.from || from > viewport.to) return [];
		const rect = this.view.coordsAtPos(from, 1);
		if (!rect) return [];
		const offset = scrollDOM.scrollTop - paneTop;
		const isResolved = comment.status === "resolved";
		return [{ id: comment.id, isResolved, top: rect.top + offset, bottom: rect.bottom + offset }];
	}

	private draw(layout: Layout): void {
		const next = JSON.stringify(layout);
		if (next === this.drawn) return;
		this.drawn = next;
		this.reserveMargin(layout.missingMargin);
		this.layer.empty();
		for (const row of layout.rows) this.drawIcon(layout, row);
	}

	/** An attribute, because CodeMirror rewrites the classes of this element. */
	private reserveMargin(missing: number): void {
		const { dom } = this.view;
		if (missing === 0) dom.removeAttribute(MARGIN_ATTRIBUTE);
		else dom.setAttribute(MARGIN_ATTRIBUTE, "");
		dom.setCssProps({ "--postilla-missing-margin": `${missing}px` });
	}

	private drawIcon({ left, width }: Layout, row: IconRow): void {
		const button = this.layer.createEl("button", {
			cls: "postilla-icon",
			attr: { type: "button", "aria-label": labelOf(row) },
		});
		button.toggleClass("postilla-icon-resolved", row.isResolved);
		drawGlyph(button.createSpan({ cls: "postilla-icon-glyph" }), row);
		button.setCssProps({ "--postilla-center": `${row.center}px` });
		button.setCssStyles({
			left: `${left}px`,
			top: `${row.top}px`,
			width: `${width}px`,
			height: `${row.height}px`,
		});
		// Keeps the cursor and the keyboard as they are.
		button.addEventListener("mousedown", (event) => event.preventDefault());
		button.addEventListener("click", () => this.onOpen(row.ids));
	}

	destroy(): void {
		this.reserveMargin(0);
		this.layer.remove();
	}
}

function labelOf({ ids, isResolved }: IconRow): string {
	if (ids.length === 1) return isResolved ? "Apri commento risolto" : "Apri commento";
	return `Apri ${ids.length} commenti${isResolved ? " risolti" : ""}`;
}

/** The number wins over the check: it is the only hint that there are more comments. */
function drawGlyph(glyph: HTMLElement, { ids, isResolved }: IconRow): void {
	const isSingle = ids.length === 1;
	setIcon(glyph, isSingle && !isResolved ? "message-square-text" : "message-square");
	if (!isSingle) glyph.createSpan({ cls: "postilla-icon-count", text: String(ids.length) });
	else if (isResolved) setIcon(glyph.createSpan({ cls: "postilla-icon-check" }), "check");
}
