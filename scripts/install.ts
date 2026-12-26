import { existsSync } from "node:fs";
import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const vault = process.env.POSTILLA_VAULT;
if (!vault || !existsSync(join(vault, ".obsidian"))) {
	console.error("POSTILLA_VAULT non indica un vault di Obsidian. Controlla il file .env.");
	process.exit(1);
}

const target = join(vault, ".obsidian", "plugins", "postilla");
await mkdir(target, { recursive: true });
for (const file of ["main.js", "manifest.json", "styles.css"]) {
	await copyFile(join("dist", file), join(target, file));
}
console.log(`Installato in ${target}`);
