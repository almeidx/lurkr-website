import { timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { publicApi } from "@/lib/api.ts";
import { PUBLIC_URL } from "@/lib/site.ts";
import { clearToken, setToken } from "@/lib/token-cookie.ts";
import { isProtectedPath, RETURN_PATH_COOKIE } from "@/modules/session/protected-routes.ts";
import { LOGIN_FAILURE_PARAM } from "@/modules/session/sign-in.ts";

// The handlers of the sign-in's two server routes: `SIGN_IN_URL` (`routes/api/auth/login.ts`) sends the visitor to
// Discord, which sends them back to the callback (`routes/api/auth/callback.ts`).

const CALLBACK_PATH = "/api/auth/callback";

const STATE_COOKIE = "oauthState";
const STATE_MAX_AGE_SECONDS = 600;

const clientId = import.meta.env.VITE_DISCORD_CLIENT_ID ?? "";
if (!clientId) {
	console.warn("Missing VITE_DISCORD_CLIENT_ID environment variable. Sign-in will not work.");
}

const discordAuthorizeUrl = new URL("https://discord.com/api/oauth2/authorize");
discordAuthorizeUrl.searchParams.set("client_id", clientId);
discordAuthorizeUrl.searchParams.set("redirect_uri", new URL(CALLBACK_PATH, PUBLIC_URL).href);
discordAuthorizeUrl.searchParams.set("response_type", "code");
discordAuthorizeUrl.searchParams.set("scope", "identify guilds");
discordAuthorizeUrl.searchParams.set("prompt", "none");

const AUTHORIZE_URL_WITHOUT_STATE = discordAuthorizeUrl.href;

export function startSignIn() {
	const state = generateState();

	const authorizeUrl = new URL(AUTHORIZE_URL_WITHOUT_STATE);
	authorizeUrl.searchParams.set("state", state);

	setCookie(STATE_COOKIE, state, {
		httpOnly: true,
		maxAge: STATE_MAX_AGE_SECONDS,
		path: CALLBACK_PATH,
		sameSite: "lax",
		secure: true,
	});

	return new Response(null, {
		headers: { "Cache-Control": "no-store", Location: authorizeUrl.href },
		status: 307,
	});
}

export async function finishSignIn({ request }: { readonly request: Request }) {
	const url = new URL(request.url);
	const homeUrl = new URL("/", url);

	const expectedState = getCookie(STATE_COOKIE);
	deleteCookie(STATE_COOKIE, { path: CALLBACK_PATH });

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

	const returnUrl = getReturnUrl(url.origin);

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
		clearToken();
		return redirectTo(failureUrl);
	}

	setToken(registration.token, registration.maxAge);

	return redirectTo(returnUrl ?? homeUrl);
}

/** Where the sign-in goes back to: the protected page `requireSignIn` kept, or `null`. */
function getReturnUrl(origin: string) {
	const returnPath = getCookie(RETURN_PATH_COOKIE);
	if (!returnPath?.startsWith("/")) {
		return null;
	}

	const url = URL.parse(returnPath, origin);
	return url?.origin === origin && isProtectedPath(url.pathname) ? url : null;
}

function generateState() {
	return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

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

interface RegisterResponse {
	token: string;
	maxAge: number;
}
