import { breakTerminator, escapeText, unescapeText } from "./escape";
import type { Attribute, CommentData, Reaction, ThreadEntry } from "./types";

const ATTRIBUTE = /(\w+):(?:"([^"]*)"|(\S+))/g;
const REACTION = /^\+\s*(?:@(\d+)\s+)?(\S+\s+.+)$/;
const ENTRY = /^(.*?)(?:\s\(([^)]*)\))?:\s?([\s\S]*)$/;
const OWN_ATTRIBUTES = ["by", "at", "status", "quote"];

/** Reads the inside of a `<!--co:ID header⏎lines-->` block. */
export function parseBody(header: string, content: string): CommentData {
	const lines = content
		.split("\n")
		.map((line) => line.replace(/\r$/, ""))
		.filter((line) => line.trim() !== "");
	return {
		...parseHeader(header),
		thread: parseThread(lines.filter((line) => !REACTION.test(line))),
		reactions: lines.flatMap(parseReaction),
	};
}

function parseHeader(header: string): Omit<CommentData, "thread" | "reactions"> {
	const attributes = [...header.matchAll(ATTRIBUTE)].map((match) => ({
		key: match[1] ?? "",
		value: match[2] ?? match[3] ?? "",
	}));
	const valueOf = (key: string) => attributes.find((item) => item.key === key)?.value ?? "";
	return {
		author: valueOf("by"),
		createdAt: valueOf("at"),
		status: valueOf("status") === "resolved" ? "resolved" : "open",
		quote: valueOf("quote"),
		otherAttributes: attributes.filter((item) => !OWN_ATTRIBUTES.includes(item.key)),
	};
}

function parseThread(lines: string[]): ThreadEntry[] {
	const thread: ThreadEntry[] = [];
	for (const line of lines) {
		const entry = parseEntry(line);
		const previous = thread.at(-1);
		// Old notes may continue an entry on the next line.
		if (entry.author === "" && previous) previous.text += `\n${entry.text}`;
		else thread.push(entry);
	}
	return thread;
}

function parseEntry(line: string): ThreadEntry {
	const match = ENTRY.exec(line);
	const author = match?.[1]?.trim() ?? "";
	if (author === "") return { author: "", timestamp: "", text: unescapeText(line) };
	return { author, timestamp: match?.[2] ?? "", text: unescapeText(match?.[3] ?? "") };
}

function parseReaction(line: string): Reaction[] {
	const match = REACTION.exec(line);
	return match ? [{ entry: Number(match[1] ?? 0), content: match[2] ?? "" }] : [];
}

export function serializeBody(id: string, data: CommentData): string {
	const lines = [
		`<!--co:${id} ${serializeHeader(data)}`,
		...data.thread.map(serializeEntry),
		...data.reactions.map(serializeReaction),
		"-->",
	];
	return lines.join("\n");
}

function serializeHeader(data: CommentData): string {
	const own = [
		{ key: "by", value: data.author },
		{ key: "at", value: data.createdAt },
		{ key: "status", value: data.status },
	];
	return [
		...own.filter(({ value }) => value !== "").map(serializeAttribute),
		...(data.quote === "" ? [] : [`quote:"${data.quote}"`]),
		...data.otherAttributes.map(serializeAttribute),
	].join(" ");
}

function serializeAttribute({ key, value }: Attribute): string {
	return /^\S+$/.test(value) ? `${key}:${value}` : `${key}:"${value}"`;
}

function serializeEntry({ author, timestamp, text }: ThreadEntry): string {
	const content = breakTerminator(escapeText(text));
	if (author === "") return content;
	const signature = timestamp === "" ? author : `${author} (${timestamp})`;
	return `${signature}: ${content}`;
}

function serializeReaction({ entry, content }: Reaction): string {
	return entry === 0 ? `+${content}` : `+@${entry} ${content}`;
}
