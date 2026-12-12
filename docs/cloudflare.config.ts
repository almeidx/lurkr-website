import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		assets: {
			// Keep docs URLs slashless, matching the dashboard.
			htmlHandling: "drop-trailing-slash",
			notFoundHandling: "404-page",
		},
		compatibilityDate: "2026-09-25",
		name: "lurkr-docs",
	},
});
