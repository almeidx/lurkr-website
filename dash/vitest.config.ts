import { defineConfig } from "vitest/config";
import { twemoji } from "./vite/twemoji.ts";

export default defineConfig({
	// For what finds the emojis in a text, which comes from the images there are
	plugins: [twemoji()],
	resolve: {
		tsconfigPaths: true,
	},
	test: {
		environment: "node",
		include: ["tests/**/*.test.ts"],
	},
});
