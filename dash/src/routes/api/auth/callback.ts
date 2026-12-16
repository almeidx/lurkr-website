import { timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { publicApi } from "@/lib/api.ts";
import { isProtectedPath } from "@/modules/session/protected-routes.ts";
import {
	AUTH_CALLBACK_PATH,
	LOGIN_FAILURE_PARAM,
	OAUTH_STATE_COOKIE,
	REDIRECT_TO_COOKIE,
	TOKEN_COOKIE,
	TOKEN_COOKIE_SCOPE,
} from "@/utils/constants.ts";

export const Route = createFileRoute("/api/auth/callback")({
	server: {
		handlers: {
			GET: async ({ request }) => {
				const url = new URL(request.url);
				const homeUrl = new URL("/", url);

				const expectedState = getCookie(OAUTH_STATE_COOKIE);
				deleteCookie(OAUTH_STATE_COOKIE, { path: AUTH_CALLBACK_PATH });

				if (url.searchParams.get("error") === "access_denied") {
					return redirectTo(homeUrl);
				}

				const failureUrl = new URL(homeUrl);
				failureUrl.searchParams.set(LOGIN_FAILURE_PARAM, "1");

				if (!isMatchingState(url.searchParams.get("state"), expectedState)) {
					return redirectTo(failureUrl);
				}

				const code = url.searchParams.get("code");
				if (!code) {
					return redirectTo(failureUrl);
				}

				const returnUrl = getReturnUrl(getCookie(REDIRECT_TO_COOKIE), url.origin);

				const registration = await publicApi
					.post("auth/register", {
						headers: { "X-Environment": import.meta.env.VITE_ENVIRONMENT ?? "prod" },
						json: { code },
					})
					.json<RegisterResponse>()
					.catch((error: unknown) => {
						console.error("Failed to register user:", error);
						return null;
					});

				if (!registration) {
					deleteCookie(TOKEN_COOKIE, TOKEN_COOKIE_SCOPE);
					return redirectTo(failureUrl);
				}

				setCookie(TOKEN_COOKIE, registration.token, {
					...TOKEN_COOKIE_SCOPE,
					httpOnly: true,
					maxAge: registration.maxAge,
					sameSite: "lax",
					secure: true,
				});

				return redirectTo(returnUrl ?? homeUrl);
			},
		},
	},
});

function redirectTo(url: URL) {
	return new Response(null, { headers: { Location: url.href }, status: 307 });
}

function isMatchingState(state: string | null, expectedState: string | undefined) {
	if (!state || !expectedState) {
		return false;
	}

	const received = Buffer.from(state);
	const expected = Buffer.from(expectedState);

	return received.length === expected.length && timingSafeEqual(received, expected);
}

function getReturnUrl(redirectTo: string | undefined, origin: string) {
	if (!redirectTo?.startsWith("/")) {
		return null;
	}

	const url = URL.parse(redirectTo, origin);
	if (url?.origin !== origin || !isProtectedPath(url.pathname)) {
		return null;
	}
	return url;
}

interface RegisterResponse {
	token: string;
	maxAge: number;
}
