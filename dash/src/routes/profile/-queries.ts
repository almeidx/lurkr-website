import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { api } from "@/lib/api.ts";
import { getUserGuilds } from "@/lib/auth.ts";
import type { ApiKeyPermission } from "@/lib/guild.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

/**
 * The URL of the user's rank card background, or `null` if there is none or it can't be loaded: either way the page
 * offers to upload one.
 */
const getUserBackground = createServerFn().handler(async () => {
	try {
		const { url } = await api.get("users/@me/background").json<{ url: string }>();
		return url;
	} catch (error) {
		if (!isHTTPError(error) || error.response.status !== 404) {
			console.error("Failed to fetch the user's background", error);
		}

		return null;
	}
});

const getUserApiKeys = createServerFn().handler(async () => {
	const { keys } = await api.get("users/@me/keys").json<{ keys: ApiKey[] }>();
	return keys;
});

export function userBackgroundQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserBackground(),
		queryKey: queryKeys.userBackground(),
	});
}

export function userApiKeysQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserApiKeys(),
		queryKey: queryKeys.userApiKeys(),
	});
}

const ADMIN_GUILDS_FILTER = { botIn: true, isAdmin: true };

/**
 * The servers with Lurkr in them that the user administers, or `null` when the token is missing or expired: the ones a
 * premium guild or an API key can be given to.
 */
export function userAdminGuildsQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserGuilds({ data: ADMIN_GUILDS_FILTER }),
		queryKey: queryKeys.userAdminGuilds(),
	});
}

export interface ApiKey {
	id: string;
	name: string;
	createdAt: string;
	expiresAt: string | null;
	permission: ApiKeyPermission;
	lastUsedAt: string | null;
	guildAccess: {
		createdAt: string;
		guildId: Snowflake;
	}[];
}
