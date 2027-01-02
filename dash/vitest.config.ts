import { defineConfig } from "vitest/config";
import { emoji } from "./vite/emoji.ts";

export default defineConfig({
	plugins: [emoji()],
	resolve: {
		tsconfigPaths: true,
	},
	test: {
		environment: "node",
		include: ["tests/**/*.test.ts"],
		setupFiles: ["tests/helpers/fast-check-setup.ts"],
	},
});
