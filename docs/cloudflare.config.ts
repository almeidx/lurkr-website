import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		assets: {
			// The static export sits at the root of `dist/public`, with every URL in it under `/docs`.
			basePath: "/docs",
			// Keep docs URLs slashless, matching the dashboard.
			htmlHandling: "drop-trailing-slash",
			notFoundHandling: "404-page",
		},
		compatibilityDate: "2026-09-25",
		name: "lurkr-docs",
	},
});
