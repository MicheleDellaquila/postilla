/** An operation that was refused. The message is ready to be shown to the user. */
export class CommentError extends Error {
	override readonly name = "CommentError";
}
