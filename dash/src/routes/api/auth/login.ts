import { createFileRoute } from "@tanstack/react-router";
import { setCookie } from "@tanstack/react-start/server";
import { AUTH_CALLBACK_PATH, OAUTH_STATE_COOKIE, PUBLIC_URL } from "@/utils/constants.ts";

const STATE_MAX_AGE_SECONDS = 600;

const clientId = import.meta.env.VITE_DISCORD_CLIENT_ID ?? "";
if (!clientId) {
	console.warn("Missing VITE_DISCORD_CLIENT_ID environment variable. Sign-in will not work.");
}

const discordAuthorizeUrl = new URL("https://discord.com/api/oauth2/authorize");
discordAuthorizeUrl.searchParams.set("client_id", clientId);
discordAuthorizeUrl.searchParams.set("redirect_uri", new URL(AUTH_CALLBACK_PATH, PUBLIC_URL).href);
discordAuthorizeUrl.searchParams.set("response_type", "code");
discordAuthorizeUrl.searchParams.set("scope", "identify guilds");
discordAuthorizeUrl.searchParams.set("prompt", "none");

const AUTHORIZE_URL_WITHOUT_STATE = discordAuthorizeUrl.href;

export const Route = createFileRoute("/api/auth/login")({
	server: {
		handlers: {
			GET: () => {
				const state = generateState();

				const authorizeUrl = new URL(AUTHORIZE_URL_WITHOUT_STATE);
				authorizeUrl.searchParams.set("state", state);

				setCookie(OAUTH_STATE_COOKIE, state, {
					httpOnly: true,
					maxAge: STATE_MAX_AGE_SECONDS,
					path: AUTH_CALLBACK_PATH,
					sameSite: "lax",
					secure: true,
				});

				return new Response(null, {
					headers: { "Cache-Control": "no-store", Location: authorizeUrl.href },
					status: 307,
				});
			},
		},
	},
});

function generateState() {
	return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
