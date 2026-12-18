import tailwindcss from "@tailwindcss/vite";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import press from "fumapress/vite";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [
		press({
			// The docs site is served under lurkr.gg/docs (the dashboard owns the root).
			// On Workers Builds, Fumapress picks the Cloudflare adapter by default,
			// which builds a Worker and serves images through `/cdn-cgi/image`.
			// The site is deployed as static files, so it uses the Node.js adapter.
			adapter: "waku/adapters/node",
			basePath: "/docs/",
		}),
		fumadocsMdx(),
		tailwindcss(),
	],
});
