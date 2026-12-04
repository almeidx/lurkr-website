import latinFontUrl from "@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2?url";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import type { PropsWithChildren } from "react";
import { Toaster } from "sonner";
import { CookieNotice } from "@/components/cookie-notice.tsx";
import { NavigationProgress } from "@/components/navigation-progress.tsx";
import { Footer } from "@/components/navigation/footer.tsx";
import { NavbarUserButton } from "@/components/navigation/navbar-user-button.tsx";
import { Navbar } from "@/components/navigation/navbar.tsx";
import { PreviewWarning } from "@/components/preview-warning.tsx";
import { NotFound, RootError } from "@/components/route-errors.tsx";
import { SvgGradients } from "@/components/svg-gradients.tsx";
import { VersionChecker } from "@/components/version-checker.tsx";
import { getCurrentUser } from "@/lib/auth.ts";
import { BUILD_ID } from "@/utils/build-id.ts";
import { BRAND_COLOR, COOKIE_NOTICE_ACK, COOKIE_NOTICE_COOKIE, DESCRIPTION, PUBLIC_URL } from "@/utils/constants.ts";
import stylesheetUrl from "@/styles/globals.css?url";

const isPreview = import.meta.env.VITE_ENVIRONMENT !== "prod" && !import.meta.env.DEV;

const getDocumentState = createServerFn().handler(() => ({
	buildId: BUILD_ID,
	hasAcceptedCookies: getCookie(COOKIE_NOTICE_COOKIE) === COOKIE_NOTICE_ACK,
}));

// The navbar is on every page, where a failure could only be caught by the root route and would replace the whole
// site with it. An API failure falls back to the signed-out button instead.
const getNavbarUser = createServerFn().handler(async () => {
	try {
		return await getCurrentUser();
	} catch (error) {
		console.error("Failed to fetch the current user", error);
		return null;
	}
});

export const Route = createRootRoute({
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
	loader: async () => ({ ...(await getDocumentState()), user: getNavbarUser() }),
	notFoundComponent: NotFound,
	shellComponent: RootDocument,
	staleTime: Number.POSITIVE_INFINITY,
});

function RootDocument({ children }: PropsWithChildren) {
	return (
		<html className="dark" lang="en" style={{ colorScheme: "dark" }}>
			<head>
				<HeadContent />
			</head>
			<body className="flex min-h-screen flex-col scroll-smooth bg-background font-sans text-foreground antialiased selection:bg-accent selection:text-accent-foreground">
				{children}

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
			<Toaster closeButton richColors theme="dark" />
		</>
	);
}
