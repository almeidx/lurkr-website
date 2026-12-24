import { isProtectedPath } from "@/modules/session/protected-routes.ts";

// A sign-in is one value, kept in one cookie: the state Discord has to send back, then the path to go back to. The path
// lives as long as the sign-in it was asked for, and starting another one replaces both.

interface SignInAttempt {
	readonly returnPath: string;
	readonly state: string;
}

export function serializeSignInAttempt({ returnPath, state }: SignInAttempt) {
	return `${state}${returnPath}`;
}

export function parseSignInAttempt(cookie: string): SignInAttempt {
	// The state is hexadecimal: the first slash is the path's
	const [state = ""] = cookie.split("/", 1);
	return { returnPath: cookie.slice(state.length), state };
}

// Browsers refuse a cookie over 4096 bytes, and escaping it can triple the path's length
const MAX_RETURN_PATH_LENGTH = 1000;

/** Where a sign-in goes back to: the protected page it was asked for, or the home page. */
export function getReturnUrl(returnPath: string | null, origin: string) {
	const url = returnPath?.startsWith("/") ? URL.parse(returnPath, origin) : null;

	return url?.origin === origin && isProtectedPath(url.pathname) && url.pathname.length <= MAX_RETURN_PATH_LENGTH
		? url
		: new URL("/", origin);
}
