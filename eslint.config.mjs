import obsidianmd from "eslint-plugin-obsidianmd";

export default [
	{ ignores: ["dist/", "node_modules/", "scripts/", "test/", "eslint.config.mjs"] },
	...obsidianmd.configs.recommended,
	{
		files: ["src/**/*.ts"],
		languageOptions: {
			parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
		},
		rules: {
			"obsidianmd/ui/sentence-case": ["warn", { brands: ["Document Comments", "Postilla"] }],
		},
	},
];
