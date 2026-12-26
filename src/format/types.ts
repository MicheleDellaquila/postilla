export interface TextRange {
	from: number;
	to: number;
}

export type CommentStatus = "open" | "resolved";

export interface ThreadEntry {
	author: string;
	/** ISO-8601, or empty when the entry carries none. */
	timestamp: string;
	text: string;
}

/** Kept as written, because reactions have no interface here. */
export interface Reaction {
	/** Zero-based index of the thread entry it belongs to. */
	entry: number;
	/** Emoji and authors, still in their stored form. */
	content: string;
}

export interface Attribute {
	key: string;
	value: string;
}

export interface CommentData {
	author: string;
	createdAt: string;
	status: CommentStatus;
	/** Stored copy of the commented text, used to find it again. */
	quote: string;
	/** Attributes without an interface here, such as `line` for code comments. */
	otherAttributes: Attribute[];
	thread: ThreadEntry[];
	reactions: Reaction[];
}

/** Every piece of a comment found in a note. Copies made by hand repeat pieces. */
export interface ParsedComment extends CommentData {
	id: string;
	opens: TextRange[];
	closes: TextRange[];
	bodies: TextRange[];
}
