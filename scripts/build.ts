import { copyFile, mkdir } from "node:fs/promises";
import { build } from "esbuild";

await mkdir("dist", { recursive: true });
await build({
	entryPoints: ["src/main.ts"],
	outfile: "dist/main.js",
	bundle: true,
	format: "cjs",
	target: "es2020",
	// Obsidian provides these, and only its own copies share state with the editor.
	external: [
		"obsidian",
		"@codemirror/commands",
		"@codemirror/language",
		"@codemirror/state",
		"@codemirror/view",
	],
	treeShaking: true,
	logLevel: "info",
});
await copyFile("manifest.json", "dist/manifest.json");
await copyFile("styles.css", "dist/styles.css");
