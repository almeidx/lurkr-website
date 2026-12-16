import { loadEnv, type Plugin } from "vite";
import {
	BOT_INVITE,
	GITHUB_REPOSITORY_URL,
	PATREON_URL,
	SUPPORT_SERVER_INVITE,
	TOPGG_URL,
} from "../../shared/shared-links.ts";

const TEMPORARY = 307;
const PERMANENT = 308;

const EXTERNAL_REDIRECTS = [
	{ destination: BOT_INVITE, source: "/invite", status: TEMPORARY },
	{ destination: PATREON_URL, source: "/patreon", status: TEMPORARY },
	{ destination: `${TOPGG_URL}&utm_campaign=redirect`, source: "/vote", status: PERMANENT },
	{ destination: GITHUB_REPOSITORY_URL, source: "/github", status: PERMANENT },
	{ destination: SUPPORT_SERVER_INVITE, source: "/support", status: PERMANENT },
];

const MOVED_DOCS_PAGES = ["/api", "/api/changelog", "/changelog", "/premium-perks", "/troubleshooting"];
const MOVED_DOCS_SECTIONS = [
	"/api/endpoints",
	"/config-commands",
	"/guides",
	"/leveling-commands",
	"/utility-commands",
];

const SITEMAP_PAGES = [
	{ changeFrequency: "monthly", path: "", priority: 1 },
	{ changeFrequency: "monthly", path: "levels", priority: 0.8 },
	{ changeFrequency: "monthly", path: "levels/calculator", priority: 0.7 },
	{ changeFrequency: "monthly", path: "premium", priority: 0.7 },
	{ changeFrequency: "daily", path: "status", priority: 0.5 },
	{ changeFrequency: "yearly", path: "privacy", priority: 0.4 },
	{ changeFrequency: "yearly", path: "terms", priority: 0.4 },
];

function redirects() {
	const rules = [
		...EXTERNAL_REDIRECTS.map(({ destination, source, status }) => `${source} ${destination} ${status}`),
		...[...MOVED_DOCS_PAGES, ...MOVED_DOCS_SECTIONS].map((path) => `${path} /docs${path} ${PERMANENT}`),
		...MOVED_DOCS_SECTIONS.map((section) => `${section}/* /docs${section}/:splat ${PERMANENT}`),
		`/guilds/:guildId/miscellaneous /guilds/:guildId/auto-publishing ${PERMANENT}`,
	];

	return `${rules.join("\n")}\n`;
}

function robots(isProduction: boolean, publicUrl: URL) {
	const lines = isProduction
		? [
				"User-Agent: *",
				"Allow: /",
				"Allow: /guilds$",
				"Disallow: /api/",
				"Disallow: /guilds/",
				...EXTERNAL_REDIRECTS.map(({ source }) => `Disallow: ${source}`),
				"",
				`Sitemap: ${publicUrl}sitemap.xml`,
			]
		: ["User-Agent: *", "Disallow: /"];

	return `${lines.join("\n")}\n`;
}

function sitemapIndex(publicUrl: URL) {
	return `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
	<sitemap>
		<loc>${publicUrl}sitemap-dashboard.xml</loc>
	</sitemap>
	<sitemap>
		<loc>${publicUrl}docs/sitemap.xml</loc>
	</sitemap>
</sitemapindex>
`;
}

function dashboardSitemap(publicUrl: URL) {
	const urls = SITEMAP_PAGES.map(
		({ changeFrequency, path, priority }) => `	<url>
		<loc>${publicUrl}${path}</loc>
		<changefreq>${changeFrequency}</changefreq>
		<priority>${priority}</priority>
	</url>`,
	);

	return `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
}

const CONTENT_TYPES: Record<string, string> = {
	txt: "text/plain; charset=utf-8",
	xml: "application/xml",
};

export function staticFiles(): Plugin {
	let files: Record<string, string> = {};

	return {
		configResolved(config) {
			const env = loadEnv(config.mode, config.envDir || config.root, "VITE_");
			const publicUrl = new URL(env.VITE_URL || "https://lurkr.gg");

			files = {
				"robots.txt": robots(env.VITE_ENVIRONMENT === "prod", publicUrl),
				"sitemap.xml": sitemapIndex(publicUrl),
				"sitemap-dashboard.xml": dashboardSitemap(publicUrl),
			};
		},
		configureServer(server) {
			server.middlewares.use((request, response, next) => {
				const name = request.url?.split("?")[0]?.slice(1) ?? "";
				const file = Object.hasOwn(files, name) ? files[name] : undefined;
				if (file === undefined) {
					next();
					return;
				}

				response.setHeader("Content-Type", CONTENT_TYPES[name.split(".").at(-1) ?? ""] ?? "text/plain");
				response.end(file);
			});
		},
		generateBundle() {
			if (this.environment.name !== "client") {
				return;
			}

			for (const [fileName, source] of Object.entries({ ...files, _redirects: redirects() })) {
				this.emitFile({ fileName, source, type: "asset" });
			}
		},
		name: "lurkr:static-files",
	};
}
