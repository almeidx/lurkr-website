import { defineConfig } from "vitest/config";
import { twemoji } from "./vite/twemoji.ts";

export default defineConfig({
	// For what finds the emojis in a text, which is built from the dataset of emojis
	plugins: [twemoji()],
	resolve: {
		tsconfigPaths: true,
	},
	test: {
		environment: "node",
		include: ["tests/**/*.test.ts"],
	},
});
