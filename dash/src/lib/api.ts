import ky, { type AfterResponseHook, type BeforeErrorHook, type BeforeRequestHook, isHTTPError, isKyError } from "ky";
import { clearToken, getToken } from "@/lib/token-cookie.ts";
import { Time } from "@/utils/time.ts";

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

/**
 * Keeps the credentials of a request that failed out of the logs: the request and its options hold the headers, with the
 * user's token or an internal key, and a console prints every enumerable field of an error. Both can still be read.
 */
const hideCredentials: BeforeErrorHook = ({ error }) => {
	if (isKyError(error)) {
		for (const field of ["request", "options"]) {
			if (field in error) {
				Object.defineProperty(error, field, { enumerable: false });
			}
		}
	}

	return error;
};

const SIGNED_OUT_STATUS = 401;

// Without a token the API can only refuse a request for the user's own data, so it isn't asked.
function refuseWithoutAsking(request: Request) {
	return new URL(request.url).pathname.includes("/users/@me")
		? Response.json({ message: "Unauthorized" }, { status: SIGNED_OUT_STATUS, statusText: "Unauthorized" })
		: request;
}

/** Resolves a request for the signed-in user's own data, or `null` when the token is missing or expired. */
export async function signedInOrNull<Data>(request: Promise<Data>): Promise<Data | null> {
	try {
		return await request;
	} catch (error) {
		if (isHTTPError(error) && error.response.status === SIGNED_OUT_STATUS) {
			return null;
		}

		throw error;
	}
}

const forwardTokenCookie: BeforeRequestHook = ({ request }) => {
	if (!import.meta.env.SSR) {
		return request;
	}

	const token = getToken();
	if (!token) {
		return refuseWithoutAsking(request);
	}

	request.headers.set("Authorization", `Bearer ${token}`);
	return request;
};

const clearMalformedToken: AfterResponseHook = ({ response }) => {
	if (response.headers.get("x-auth-error") === "malformed") {
		try {
			clearToken();
		} catch {
			// The response headers were already sent.
		}
	}
};

// Someone waits about 10 seconds for a page. A request is retried 3 times at most, so its waits add up to 9.
const MAX_RETRY_WAIT = 3 * Time.Seconds;

/**
 * Whether the API asks for a longer wait than `maxRetryAfter`. Such a request fails at once: ky alone would cut the
 * wait short and retry anyway, and the API bans clients that keep asking while they are rate limited.
 */
function asksForLongWait(error: Error) {
	if (!isHTTPError(error)) {
		return false;
	}

	const { afterStatusCodes, maxRetryAfter } = error.options.retry;
	const retryAfter = error.response.headers.get("Retry-After");
	if (retryAfter === null || !afterStatusCodes.includes(error.response.status)) {
		return false;
	}

	// Seconds or a date
	const seconds = Number(retryAfter);
	const wait = Number.isNaN(seconds) ? Date.parse(retryAfter) - Date.now() : seconds * Time.Seconds;

	return wait > maxRetryAfter;
}

/**
 * Anonymous requests. They carry no credentials, so the server can share their responses between visitors: see
 * `cachedPublicGet`.
 */
export const publicApi = ky.create({
	headers: import.meta.env.SSR ? { "User-Agent": "LurkrWebsite/1.0" } : undefined,
	hooks: { beforeError: [appendApiMessage, hideCredentials] },
	prefix: import.meta.env.VITE_API_URL,
	retry: {
		limit: 3,
		// Also cuts short the wait for `X-RateLimit-Reset`, which ky falls back to: the API sends it with every answer, so
		// on a 503 it says nothing about when to retry.
		maxRetryAfter: MAX_RETRY_WAIT,
		// `undefined` leaves the decision to the other options
		shouldRetry: ({ error }) => (asksForLongWait(error) ? false : undefined),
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
