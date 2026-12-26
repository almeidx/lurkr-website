import { type MakeRouteMatchUnion, redirect, rootRouteId } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { isBot } from "isbot";
import { getToken } from "@/lib/token-cookie.ts";
import { currentUserQueryOptions } from "@/modules/session/api.ts";
import { currentSession } from "@/modules/session/session-state.ts";
import { SIGN_IN_URL } from "@/modules/session/sign-in.ts";
import { RETURN_PATH_PARAM } from "@/modules/session/signed-in-pages.ts";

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
 * Sends signed-out visitors to sign in. Only the server can read the token cookie, but in the browser the session is
 * already loaded for the navbar (`loadSession`): a signed-in user is let through without asking the server again. The
 * routes' own server functions are what enforce access.
 *
 * Call it from a `beforeLoad` annotated to return `Promise<void>`: inferring that from this call would make the
 * route's type depend on itself, through `matches`.
 */
export async function requireSignIn({ location, matches }: RequireSignInOptions): Promise<void> {
	for (const match of matches) {
		if (match.routeId !== rootRouteId || !match.loaderData) {
			continue;
		}

		const loaded = await match.loaderData.session;
		const user = match.context.queryClient.getQueryData(currentUserQueryOptions().queryKey);
		if (currentSession(user, loaded).status === "signedIn") {
			return;
		}
	}

	await redirectSignedOut({ data: { pathname: location.pathname } });
}

interface RequireSignInOptions {
	readonly location: { readonly pathname: string };
	readonly matches: readonly MakeRouteMatchUnion[];
}
