import { type MakeRouteMatchUnion, redirect, rootRouteId } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { isBot } from "isbot";
import { getToken } from "@/lib/token-cookie.ts";
import { SIGN_IN_URL } from "@/modules/session/sign-in.ts";

// Pathnames that require a signed-in user. Their routes call `requireSignIn` before loading, and a sign-in only sends
// users back to one of these.
const PROTECTED_ROUTES = [/^\/guilds(?:\/|$)/, /^\/profile(?:\/|$)/, /^\/levels\/[^/]+\/me$/];

/** On the sign-in URL: the protected page a signed-out visitor asked for, for that sign-in to go back to. */
export const RETURN_PATH_PARAM = "returnPath";

export function isProtectedPath(pathname: string) {
	return PROTECTED_ROUTES.some((route) => route.test(pathname));
}

const redirectSignedOut = createServerFn()
	.validator(({ pathname }: { pathname: string }) => ({ pathname }))
	.handler(({ data: { pathname } }) => {
		if (getToken() || isBot(getRequestHeader("user-agent"))) {
			return;
		}

		const search = new URLSearchParams({ [RETURN_PATH_PARAM]: pathname });

		// The sign-in URL is a server-only route: without `reloadDocument` the browser's router navigates to it
		// client-side, finds nothing to render and shows the 404 page.
		throw redirect({ href: `${SIGN_IN_URL}?${search}`, reloadDocument: true });
	});

/**
 * Sends signed-out visitors to sign in. Only the server can read the token cookie, but in the browser the root route
 * has already loaded the user for the navbar (`loadSessionUser`): a signed-in user is let through without asking the
 * server again. The routes' own server functions are what enforce access.
 *
 * Call it from a `beforeLoad` annotated to return `Promise<void>`: inferring that from this call would make the
 * route's type depend on itself, through `matches`.
 */
export async function requireSignIn({ location, matches }: RequireSignInOptions): Promise<void> {
	for (const match of matches) {
		if (match.routeId === rootRouteId && (await match.loaderData?.user)) {
			return;
		}
	}

	await redirectSignedOut({ data: { pathname: location.pathname } });
}

interface RequireSignInOptions {
	readonly location: { readonly pathname: string };
	readonly matches: readonly MakeRouteMatchUnion[];
}
