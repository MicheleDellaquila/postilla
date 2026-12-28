/** Text not sent yet, kept while the note stays open. */
export class Drafts {
	private readonly texts = new Map<string, string>();

	read(key: string, fallback = ""): string {
		return this.texts.get(key) ?? fallback;
	}

	write(key: string, text: string): void {
		this.texts.set(key, text);
	}

	discard(key: string): void {
		this.texts.delete(key);
	}

	discardAll(prefix: string): void {
		for (const key of this.texts.keys()) {
			if (key.startsWith(prefix)) this.texts.delete(key);
		}
	}
}
