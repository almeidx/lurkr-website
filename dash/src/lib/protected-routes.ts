import { redirect } from "@tanstack/react-router";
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

export const requireSignIn = createServerFn()
	.validator(({ location, preload }: { location: { pathname: string }; preload: boolean }) => ({
		pathname: location.pathname,
		preload,
	}))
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

		throw redirect({ href: SIGN_IN_URL });
	});
