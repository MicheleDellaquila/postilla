import { copyFile, mkdir } from "node:fs/promises";
import { build } from "esbuild";

await mkdir("dist", { recursive: true });
await build({
	entryPoints: ["src/main.ts"],
	outfile: "dist/main.js",
	bundle: true,
	format: "cjs",
	target: "es2020",
	external: ["obsidian", "@codemirror/state", "@codemirror/view", "@codemirror/language"],
	treeShaking: true,
	logLevel: "info",
});
await copyFile("manifest.json", "dist/manifest.json");
await copyFile("styles.css", "dist/styles.css");
