import type { ParsedComment } from "../format/types";

/** One row for each comment on the same line. Tapping a row opens it. */
export function renderCommentList(
	parent: HTMLElement,
	comments: ParsedComment[],
	onOpen: (id: string) => void,
): void {
	for (const comment of comments) {
		const row = parent.createEl("button", {
			cls: "postilla-list-row",
			attr: { type: "button" },
		});
		row.createDiv({ cls: "postilla-list-quote", text: comment.quote });
		row.createDiv({ cls: "postilla-list-text", text: comment.thread[0]?.text ?? "" });
		row.createDiv({ cls: "postilla-list-detail", text: detailOf(comment) });
		row.addEventListener("click", () => onOpen(comment.id));
	}
}

function detailOf(comment: ParsedComment): string {
	const replies = comment.thread.length - 1;
	const count = replies === 1 ? "1 risposta" : `${replies} risposte`;
	return [comment.status === "resolved" ? "Risolto" : "", replies > 0 ? count : ""]
		.filter((part) => part !== "")
		.join(" · ");
}
