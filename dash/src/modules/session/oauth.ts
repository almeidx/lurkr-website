import { timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { publicApi } from "@/lib/api.ts";
import { PUBLIC_URL } from "@/lib/site.ts";
import { clearToken, setToken } from "@/lib/token-cookie.ts";
import { RETURN_PATH_PARAM } from "@/modules/session/protected-routes.ts";
import { getReturnUrl, parseSignInAttempt, serializeSignInAttempt } from "@/modules/session/sign-in-attempt.ts";
import { LOGIN_FAILURE_PARAM } from "@/modules/session/sign-in.ts";

// The handlers of the sign-in's two server routes: `SIGN_IN_URL` (`routes/api/auth/login.ts`) sends the visitor to
// Discord, which sends them back to the callback (`routes/api/auth/callback.ts`).

const CALLBACK_PATH = "/api/auth/callback";

const ATTEMPT_COOKIE = "oauthState";
const ATTEMPT_MAX_AGE_SECONDS = 600;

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

export function startSignIn({ request }: { readonly request: Request }) {
	const url = new URL(request.url);
	const { pathname: returnPath } = getReturnUrl(url.searchParams.get(RETURN_PATH_PARAM), url.origin);
	const state = generateState();

	const authorizeUrl = new URL(AUTHORIZE_URL_WITHOUT_STATE);
	authorizeUrl.searchParams.set("state", state);

	setCookie(ATTEMPT_COOKIE, serializeSignInAttempt({ returnPath, state }), {
		httpOnly: true,
		maxAge: ATTEMPT_MAX_AGE_SECONDS,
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

	const attempt = parseSignInAttempt(getCookie(ATTEMPT_COOKIE) ?? "");
	deleteCookie(ATTEMPT_COOKIE, { path: CALLBACK_PATH });

	if (url.searchParams.get("error") === "access_denied") {
		return redirectTo(homeUrl);
	}

	const failureUrl = new URL(homeUrl);
	failureUrl.searchParams.set(LOGIN_FAILURE_PARAM, "1");

	if (!isMatchingState(url.searchParams.get("state"), attempt.state)) {
		return redirectTo(failureUrl);
	}

	const code = url.searchParams.get("code");
	if (!code) {
		return redirectTo(failureUrl);
	}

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

	return redirectTo(getReturnUrl(attempt.returnPath, url.origin));
}

function generateState() {
	return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function redirectTo(url: URL) {
	return new Response(null, { headers: { Location: url.href }, status: 307 });
}

function isMatchingState(state: string | null, expectedState: string) {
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
