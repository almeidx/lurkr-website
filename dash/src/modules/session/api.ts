import { createServerFn } from "@tanstack/react-start";
import { deleteCookie } from "@tanstack/react-start/server";
import { isHTTPError } from "ky";
import { api } from "@/lib/api.ts";
import type { UserGuildInfo } from "@/modules/dashboard/api-types.ts";
import { TOKEN_COOKIE, TOKEN_COOKIE_SCOPE } from "@/utils/constants.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

export const getCurrentUser = createServerFn().handler(async () => {
	try {
		return await api.get("users/@me").json<User>();
	} catch (error) {
		if (isHTTPError(error) && error.response.status === 401) {
			return null;
		}

		throw error;
	}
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
	backgroundBlacklistedUntil: string | null;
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
