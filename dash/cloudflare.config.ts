import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		compatibilityDate: "2026-09-25",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "src/server.ts",
		// The values the Worker reads from `process.env`. They are set on the deployed Worker, and in `.env` for development.
		// One that is not declared here does not reach the Worker in development, and a deploy does not keep it.
		env: {
			BACKGROUNDS_BUCKET_DOMAIN: bindings.secret(),
			LEVELS_METADATA_KEY: bindings.secret(),
		},
		name: "lurkr-dash",
		observability: { enabled: true },
	},
});
