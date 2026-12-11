import { statSync } from "node:fs";
import { versionCheck } from "@almeidx/version-check-vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import icons from "unplugin-icons/vite";
import { defineConfig } from "vite";
import { emoji } from "./vite/emoji.ts";
import { staticFiles } from "./vite/static-files.ts";

// 1Password uses a named pipe for the `.env file that makes vite crash.
const envIsPipe = statSync(new URL(".env", import.meta.url), { throwIfNoEntry: false })?.isFIFO() ?? false;

// The loaders of the dashboard routes import the API client and validation schemas, which would otherwise be in the entry
// chunk every page loads. Bundled with the route's component, they are fetched with it, on intent or at hydration.
const DASHBOARD_ROUTE_ID = /^\/(?:guilds|profile)\//;

export default defineConfig(({ command }) => ({
	environments: {
		client: {
			build: {
				rolldownOptions: {
					output: {
						// What makes `src/polyfills.ts`, the entry's first import, run before every other module: without it,
						// modules in the chunks the entry imports would run first.
						strictExecutionOrder: true,
					},
				},
			},
		},
	},
	plugins: [
		tailwindcss(),
		// The Worker reads its bindings through `process.env`, so nothing uses the generated `Env` types.
		cloudflare({ types: { generate: false } }),
		tanstackStart({
			router: {
				codeSplittingOptions: {
					splitBehavior: ({ routeId }) =>
						DASHBOARD_ROUTE_ID.test(routeId)
							? [["loader", "component"], ["errorComponent"], ["notFoundComponent"]]
							: undefined,
				},
			},
		}),
		versionCheck({
			buildId:
				command === "build" ? process.env.WORKERS_CI_COMMIT_SHA?.slice(0, 7) || Date.now().toString(36) : undefined,
		}),
		staticFiles(),
		emoji(),
		icons({
			compiler: "jsx",
			// Gravity UI icons are drawn for 16px and were always rendered at that size; the rest follow the font size.
			iconCustomizer(collection, _icon, props) {
				if (collection === "gravity-ui") {
					props.width = "16";
					props.height = "16";
				}
			},
			jsx: "react",
			scale: 1,
		}),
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
