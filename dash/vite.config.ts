import { statSync } from "node:fs";
import { versionCheck } from "@almeidx/version-check-vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { staticFiles } from "./vite/static-files.ts";

// 1Password uses a named pipe for the `.env file that makes vite crash.
const envIsPipe = statSync(new URL(".env", import.meta.url), { throwIfNoEntry: false })?.isFIFO() ?? false;

export default defineConfig(({ command }) => ({
	plugins: [
		tailwindcss(),
		cloudflare({ viteEnvironment: { name: "ssr" } }),
		tanstackStart(),
		versionCheck({
			buildId:
				command === "build" ? process.env.WORKERS_CI_COMMIT_SHA?.slice(0, 7) || Date.now().toString(36) : undefined,
		}),
		staticFiles(),
		react({ compiler: true }),
	],
	resolve: {
		tsconfigPaths: true,
	},
	server: {
		port: 3000,
		watch: envIsPipe ? { ignored: ["**/.env"] } : undefined,
	},
}));
