import { Notice } from "obsidian";
import { CommentError } from "../comments/errors";

/** Result of an action, or nothing when it was refused: then the user reads why. */
export function orNotice<T>(action: () => T): T[] {
	try {
		return [action()];
	} catch (error) {
		if (!(error instanceof CommentError)) throw error;
		new Notice(error.message);
		return [];
	}
}
