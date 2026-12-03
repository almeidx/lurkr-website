import { createIsomorphicFn } from "@tanstack/react-start";
import { deleteCookie, getCookie } from "@tanstack/react-start/server";
import ky, { type AfterResponseHook, type BeforeErrorHook, type BeforeRequestHook, isHTTPError } from "ky";
import { TOKEN_COOKIE, TOKEN_COOKIE_SCOPE } from "@/utils/constants.ts";

if (!import.meta.env.VITE_API_URL) {
	throw new Error("VITE_API_URL is not defined");
}

const appendApiMessage: BeforeErrorHook = ({ error }) => {
	if (!isHTTPError(error)) {
		return error;
	}

	const { data, response } = error;

	error.message = response.statusText || response.status.toString();
	if (typeof data === "object" && data !== null && "message" in data && typeof data.message === "string") {
		error.message += `: ${data.message}`;
	}

	return error;
};

// This module is also bundled for the browser, where the token cookie is HttpOnly: both of these do nothing there.
const getServerToken = createIsomorphicFn().server(() => getCookie(TOKEN_COOKIE));
const clearServerToken = createIsomorphicFn().server(() => {
	try {
		deleteCookie(TOKEN_COOKIE, TOKEN_COOKIE_SCOPE);
	} catch {
		// The response headers were already sent.
	}
});

// Without a token the API can only refuse a request for the user's own data, so it isn't asked.
function refuseWithoutAsking(request: Request) {
	return new URL(request.url).pathname.includes("/users/@me")
		? Response.json({ message: "Unauthorized" }, { status: 401, statusText: "Unauthorized" })
		: request;
}

const forwardTokenCookie: BeforeRequestHook = ({ request }) => {
	if (!import.meta.env.SSR) {
		return request;
	}

	const token = getServerToken();
	if (!token) {
		return refuseWithoutAsking(request);
	}

	request.headers.set("Authorization", `Bearer ${token}`);
	return request;
};

const clearMalformedToken: AfterResponseHook = ({ response }) => {
	if (response.headers.get("x-auth-error") === "malformed") {
		clearServerToken();
	}
};

/**
 * Anonymous requests. They carry no credentials, so the server can share their responses between visitors: see
 * `cachedPublicGet`.
 */
export const publicApi = ky.create({
	headers: import.meta.env.SSR ? { "User-Agent": "LurkrWebsite/1.0" } : undefined,
	hooks: { beforeError: [appendApiMessage] },
	prefix: import.meta.env.VITE_API_URL,
	retry: {
		limit: 3,
		statusCodes: [429, 500, 502, 503, 504],
	},
	timeout: 30_000,
});

/**
 * Requests on behalf of the signed-in user. Browsers send the HttpOnly token cookie themselves; on the server it is
 * forwarded as a bearer token.
 */
export const api = publicApi.extend({
	credentials: "include",
	hooks: {
		afterResponse: [clearMalformedToken],
		beforeRequest: [forwardTokenCookie],
	},
});
