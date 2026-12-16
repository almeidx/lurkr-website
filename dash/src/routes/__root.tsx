import latinFontUrl from "@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2?url";
import { Toast } from "@heroui/react";
import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, HeadContent, Outlet, ScriptOnce, Scripts } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import type { PropsWithChildren } from "react";
import { CookieNotice } from "@/components/layout/cookie-notice.tsx";
import { Footer } from "@/components/layout/footer.tsx";
import { Navbar } from "@/components/layout/navbar.tsx";
import { NavigationProgress } from "@/components/layout/navigation-progress.tsx";
import { PreviewWarning } from "@/components/layout/preview-warning.tsx";
import { SvgGradients } from "@/components/layout/svg-gradients.tsx";
import { VersionChecker } from "@/components/layout/version-checker.tsx";
import { NotFound, RootError } from "@/components/route-errors.tsx";
import { BUILD_ID } from "@/lib/build-id.ts";
import {
	COLOR_SCHEME_SCRIPT,
	ColorSchemeContext,
	parseColorSchemePreference,
	setColorSchemePreference,
	useColorSchemePreference,
	useResolvedColorScheme,
} from "@/lib/color-scheme.ts";
import { NavbarUserButton } from "@/modules/session/navbar-user-button.tsx";
import { currentUserQueryOptions } from "@/modules/session/queries.ts";
import {
	BRAND_COLOR,
	COLOR_SCHEME_COOKIE,
	COOKIE_NOTICE_ACK,
	COOKIE_NOTICE_COOKIE,
	DESCRIPTION,
	PUBLIC_URL,
} from "@/utils/constants.ts";
import stylesheetUrl from "@/styles/globals.css?url";

const isPreview = import.meta.env.VITE_ENVIRONMENT !== "prod" && !import.meta.env.DEV;

const getDocumentState = createServerFn().handler(() => ({
	buildId: BUILD_ID,
	colorScheme: parseColorSchemePreference(getCookie(COLOR_SCHEME_COOKIE)),
	hasAcceptedCookies: getCookie(COOKIE_NOTICE_COOKIE) === COOKIE_NOTICE_ACK,
}));

export interface RouterContext {
	readonly queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
	component: RootLayout,
	errorComponent: RootError,
	head: () => ({
		links: [
			{ href: stylesheetUrl, rel: "stylesheet" },
			{ as: "font", crossOrigin: "anonymous", href: latinFontUrl, rel: "preload", type: "font/woff2" },
			{ crossOrigin: "use-credentials", href: "/manifest.json", rel: "manifest" },
			{ href: "/favicon.ico", rel: "icon", sizes: "48x48" },
			{ href: "/icon.png", rel: "icon", sizes: "512x512", type: "image/png" },
		],
		meta: [
			{ charSet: "utf8" },
			{ content: "width=device-width, initial-scale=1", name: "viewport" },
			{ content: BRAND_COLOR, name: "theme-color" },
			{ title: "Lurkr • The ultimate Discord leveling bot" },
			{ content: DESCRIPTION, name: "description" },
			{ content: "Lurkr", name: "application-name" },
			{ content: "yes", name: "mobile-web-app-capable" },
			{ content: "Lurkr", name: "apple-mobile-web-app-title" },
			{ content: "default", name: "apple-mobile-web-app-status-bar-style" },
			{ content: "Lurkr", property: "og:site_name" },
			{ content: "website", property: "og:type" },
			{ content: new URL("/opengraph-image.png", PUBLIC_URL).href, property: "og:image" },
			{ content: "image/png", property: "og:image:type" },
			{ content: "1920", property: "og:image:width" },
			{ content: "1080", property: "og:image:height" },
			{ content: "summary_large_image", name: "twitter:card" },
			...(import.meta.env.VITE_GOOGLE_SITE_VERIFICATION
				? [{ content: import.meta.env.VITE_GOOGLE_SITE_VERIFICATION, name: "google-site-verification" }]
				: []),
		],
	}),
	loader: async ({ context }) => ({
		...(await getDocumentState()),
		// The navbar is on every page, where a failure could only be caught by the root route and would replace the whole
		// site with it. An API failure falls back to the signed-out button instead. The query is the one the pages read:
		// a request asks the API for the user once.
		user: context.queryClient.query(currentUserQueryOptions()).catch((error: unknown) => {
			console.error("Failed to fetch the current user", error);
			return null;
		}),
	}),
	notFoundComponent: NotFound,
	shellComponent: RootDocument,
	staleTime: Number.POSITIVE_INFINITY,
});

function RootDocument({ children }: PropsWithChildren) {
	// The shell also wraps the error of a failed root loader, which has no data
	const preference = useColorSchemePreference(Route.useLoaderData({ select: (data) => data?.colorScheme ?? "system" }));
	const colorScheme = useResolvedColorScheme(preference);

	return (
		// The head script may replace the class before React hydrates
		<html className={colorScheme} lang="en" suppressHydrationWarning>
			<head>
				<ScriptOnce>{COLOR_SCHEME_SCRIPT}</ScriptOnce>
				<HeadContent />
			</head>
			<body className="flex min-h-screen flex-col scroll-smooth bg-background font-sans text-foreground antialiased selection:bg-accent selection:text-accent-foreground">
				<ColorSchemeContext value={{ colorScheme, preference, setPreference: setColorSchemePreference }}>
					{children}
				</ColorSchemeContext>

				{/* Above the cookie notice (z-100003), which is above modals */}
				<Toast.Provider className="z-100004" placement="bottom end" />

				<SvgGradients />
				<Scripts />
			</body>
		</html>
	);
}

function RootLayout() {
	const { buildId, hasAcceptedCookies, user } = Route.useLoaderData();

	return (
		<>
			{isPreview && <PreviewWarning />}
			<div className="flex flex-1 flex-col">
				<Navbar>
					<NavbarUserButton user={user} />
				</Navbar>
				<Outlet />
			</div>

			<Footer />

			<CookieNotice defaultHasConsented={hasAcceptedCookies} />

			{import.meta.env.DEV ? null : <VersionChecker initialVersion={buildId} />}

			<NavigationProgress />
		</>
	);
}
