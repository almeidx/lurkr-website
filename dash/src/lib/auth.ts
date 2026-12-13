import { createServerFn } from "@tanstack/react-start";
import { deleteCookie, getRequest } from "@tanstack/react-start/server";
import { isHTTPError } from "ky";
import type { UserGuildInfo } from "@/lib/guild.ts";
import { TOKEN_COOKIE, TOKEN_COOKIE_SCOPE } from "@/utils/constants.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { api } from "./api.ts";

// Rendering one page asks for the user several times: the navbar, the page and other server functions. They share one
// answer, and so one request to the API.
const requestUsers = new WeakMap<Request, Promise<User | null>>();

async function fetchCurrentUser() {
	try {
		return await api.get("users/@me").json<User>();
	} catch (error) {
		if (isHTTPError(error) && error.response.status === 401) {
			return null;
		}

		throw error;
	}
}

export const getCurrentUser = createServerFn().handler(async () => {
	const request = getRequest();
	let user = requestUsers.get(request);

	if (!user) {
		user = fetchCurrentUser();
		requestUsers.set(request, user);
	}

	return user;
});

export const getUserGuilds = createServerFn()
	.validator((filter?: { botIn?: boolean; isAdmin?: boolean }) => filter)
	.handler(async ({ data: searchParams }) => {
		try {
			return await api.get("users/@me/guilds", { searchParams }).json<UserGuildInfo[]>();
		} catch (error) {
			if (isHTTPError(error) && error.response.status === 401) {
				return null;
			}

			throw error;
		}
	});

export const logout = createServerFn({ method: "POST" }).handler(() => {
	deleteCookie(TOKEN_COOKIE, TOKEN_COOKIE_SCOPE);
});

export interface User {
	avatar: string | null;
	accentColour: string | null;
	discriminator: string;
	hasBackground: boolean;
	globalName: string | null;
	id: Snowflake;
	locale: string | null;
	premium: PremiumTier;
	premiumGuild: {
		id: Snowflake;
		icon: string | null;
		name: string;
	} | null;
	username: string;
}

export const PremiumTier = {
	Basic: "Basic",
	Guild: "Guild",
	None: "None",
} as const;

export type PremiumTier = (typeof PremiumTier)[keyof typeof PremiumTier];
