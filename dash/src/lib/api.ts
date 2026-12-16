import ky, { type AfterResponseHook, type BeforeErrorHook, type BeforeRequestHook, isHTTPError } from "ky";
import { clearToken, getToken } from "@/lib/token-cookie.ts";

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
