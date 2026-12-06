import { type MakeRouteMatchUnion, redirect, rootRouteId } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie, getRequestHeader, setCookie } from "@tanstack/react-start/server";
import { isBot } from "isbot";
import { REDIRECT_TO_COOKIE, SIGN_IN_URL, TOKEN_COOKIE } from "@/utils/constants.ts";

// Pathnames that require a signed-in user. Their routes call `requireSignIn` before loading, and the auth callback
// only sends users back to one of these.
const PROTECTED_ROUTES = [/^\/guilds(?:\/|$)/, /^\/profile(?:\/|$)/, /^\/levels\/[^/]+\/me$/];

export function isProtectedPath(pathname: string) {
	return PROTECTED_ROUTES.some((route) => route.test(pathname));
}

const redirectSignedOut = createServerFn()
	.validator(({ pathname, preload }: { pathname: string; preload: boolean }) => ({ pathname, preload }))
	.handler(({ data: { pathname, preload } }) => {
		if (getCookie(TOKEN_COOKIE) || isBot(getRequestHeader("user-agent"))) {
			return;
		}

		if (!preload && isProtectedPath(pathname)) {
			setCookie(REDIRECT_TO_COOKIE, pathname, {
				httpOnly: true,
				maxAge: 60,
				path: "/",
				sameSite: "lax",
				secure: true,
			});
		}

		// The sign-in URL is a server-only route: without `reloadDocument` the browser's router navigates to it
		// client-side, finds nothing to render and shows the 404 page.
		throw redirect({ href: SIGN_IN_URL, reloadDocument: true });
	});

/**
 * Sends signed-out visitors to sign in. Only the server can read the token cookie, but in the browser the root route
 * has already loaded the user for the navbar: a signed-in user is let through without asking the server again. The
 * routes' own server functions are what enforce access.
 *
 * Call it from a `beforeLoad` annotated to return `Promise<void>`: inferring that from this call would make the
 * route's type depend on itself, through `matches`.
 */
export async function requireSignIn({ location, matches, preload }: RequireSignInOptions): Promise<void> {
	for (const match of matches) {
		if (match.routeId === rootRouteId && (await match.loaderData?.user)) {
			return;
		}
	}

	await redirectSignedOut({ data: { pathname: location.pathname, preload } });
}

interface RequireSignInOptions {
	readonly location: { readonly pathname: string };
	readonly matches: readonly MakeRouteMatchUnion[];
	readonly preload: boolean;
}
