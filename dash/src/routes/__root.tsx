import latinFontUrl from "@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2?url";
import { toastQueue } from "@heroui/react";
import { createRootRoute, HeadContent, Outlet, ScriptOnce, Scripts } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { type PropsWithChildren, useEffect, useState } from "react";
import { CookieNotice } from "@/components/cookie-notice.tsx";
import { NavigationProgress } from "@/components/navigation-progress.tsx";
import { Footer } from "@/components/navigation/footer.tsx";
import { Navbar } from "@/components/navigation/navbar.tsx";
import { PreviewWarning } from "@/components/preview-warning.tsx";
import { NotFound, RootError } from "@/components/route-errors.tsx";
import { SvgGradients } from "@/components/svg-gradients.tsx";
import type * as ToastRegionModule from "@/components/toast-region.tsx";
import { VersionChecker } from "@/components/version-checker.tsx";
import { getCurrentUser } from "@/lib/auth.ts";
import {
	ColorSchemeContext,
	type ColorSchemePreference,
	parseColorSchemePreference,
	persistColorSchemePreference,
	SYSTEM_COLOR_SCHEME_SCRIPT,
	useResolvedColorScheme,
} from "@/lib/color-scheme.ts";
import { BUILD_ID } from "@/utils/build-id.ts";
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
	// The shell also wraps the error of a failed root loader, which has no data
	const initialPreference = Route.useLoaderData({ select: (data) => data?.colorScheme ?? "system" });
	const [preference, setPreference] = useState(initialPreference);
	const colorScheme = useResolvedColorScheme(preference);

	function changePreference(newPreference: ColorSchemePreference) {
		persistColorSchemePreference(newPreference);
		setPreference(newPreference);
	}

	return (
		// Under the "system" preference, the script may replace the class before React hydrates
		<html className={colorScheme} lang="en" suppressHydrationWarning>
			<head>
				{preference === "system" && <ScriptOnce>{SYSTEM_COLOR_SCHEME_SCRIPT}</ScriptOnce>}
				<HeadContent />
			</head>
			<body className="flex min-h-screen flex-col scroll-smooth bg-background font-sans text-foreground antialiased selection:bg-accent selection:text-accent-foreground">
				<ColorSchemeContext value={{ colorScheme, preference, setPreference: changePreference }}>
					{children}
				</ColorSchemeContext>

				<DeferredToastRegion />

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
				<Navbar user={user} />
				<Outlet />
			</div>

			<Footer />

			<CookieNotice defaultHasConsented={hasAcceptedCookies} />

			{import.meta.env.DEV ? null : <VersionChecker initialVersion={buildId} />}

			<NavigationProgress />
		</>
	);
}

// React Compiler can't compile an `import()` inside a component
const importToastRegion = async () => import("@/components/toast-region.tsx");

// The region renders nothing until there is a toast, so its code is only loaded for the first one. That waits for the
// page to be visible: the region pauses the toasts' timers while the page is hidden, but only from when it is mounted.
// It is rendered once loaded rather than suspending, which would hold back its reveal.
function DeferredToastRegion() {
	const [toastRegion, setToastRegion] = useState<typeof ToastRegionModule | null>(null);

	useEffect(() => {
		const controller = new AbortController();
		let unsubscribe = () => {};

		function loadOnFirstToast() {
			if (document.hidden || toastQueue.visibleToasts.length === 0) {
				return;
			}

			unsubscribe();
			controller.abort();
			void importToastRegion().then(setToastRegion);
		}

		unsubscribe = toastQueue.subscribe(loadOnFirstToast);
		document.addEventListener("visibilitychange", loadOnFirstToast, { signal: controller.signal });
		loadOnFirstToast();

		return () => {
			unsubscribe();
			controller.abort();
		};
	}, []);

	return toastRegion ? <toastRegion.ToastRegion /> : null;
}
