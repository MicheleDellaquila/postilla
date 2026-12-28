import type { Message } from "../comments/edits";

export function messageNow(text: string): Message {
	return { text, createdAt: new Date().toISOString() };
}
