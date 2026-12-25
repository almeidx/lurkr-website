import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { ApiKey, CreatedApiKey, NewApiKey, UserBackground } from "@/modules/profile/api-types.ts";
import type { User } from "@/modules/session/api-types.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

const BACKGROUND = "users/@me/background";
const API_KEYS = "users/@me/keys";
const PREMIUM_GUILD = "users/@me/premium-guild";

const getUserBackground = createServerFn().handler(async (): Promise<UserBackground> => {
	try {
		const { url } = await api.get(BACKGROUND).json<{ url: string }>();
		return { status: "set", url };
	} catch (error) {
		if (isHTTPError(error)) {
			const { data, response } = error;

			if (
				response.status === 403 &&
				typeof data === "object" &&
				data !== null &&
				"blacklistedUntil" in data &&
				typeof data.blacklistedUntil === "string"
			) {
				return { status: "blacklisted", until: data.blacklistedUntil };
			}

			if (response.status === 404) {
				return { status: "none" };
			}
		}

		console.error("Failed to fetch the user's background", error);
		return { status: "unreadable" };
	}
});

const getUserApiKeys = createServerFn().handler(async () => {
	const { keys } = await api.get(API_KEYS).json<{ keys: ApiKey[] }>();
	return keys;
});

export function userBackgroundQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserBackground(),
		queryKey: [...queryKeys.currentUser(), "background"] as const,
	});
}

/**
 * The background as the user object already tells it, or `null` when it has to be asked for. A user known to be
 * blacklisted sees the notice from the user object, and the API would only refuse the background request.
 */
export function backgroundKnownFromUser(user: User | null | undefined): UserBackground | null {
	return user?.backgroundBlacklistedUntil ? { status: "blacklisted", until: user.backgroundBlacklistedUntil } : null;
}

export function userApiKeysQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserApiKeys(),
		queryKey: [...queryKeys.currentUser(), "keys"] as const,
	});
}

// The writes below are requests from the browser, which sends the token cookie itself.

export async function uploadUserBackground(file: File) {
	const body = new FormData();
	body.append("file", file);

	await api.post(BACKGROUND, { body });
}

export async function deleteUserBackground() {
	// Not retried: the dialog can't be closed while this runs, and ky would wait as long as a `Retry-After` says
	await api.delete(BACKGROUND, { retry: 0 });
}

/** Saves the user's accent colour, `null` for the default. */
export async function saveAccentColour(accentColour: string | null) {
	await api.patch("users/@me", { json: { accentColour } });
}

/** Gives the user's premium benefits to a server, and resolves to it. */
export async function assignPremiumGuild(guildId: Snowflake) {
	return api.post(PREMIUM_GUILD, { json: { guildId } }).json<NonNullable<User["premiumGuild"]>>();
}

export async function removePremiumGuild() {
	await api.delete(PREMIUM_GUILD);
}

export async function createApiKey(json: NewApiKey) {
	return api.post(API_KEYS, { json }).json<CreatedApiKey>();
}

export async function deleteApiKey(keyId: string) {
	// Not retried: the dialog can't be closed while this runs, and ky would wait as long as a `Retry-After` says
	await api.delete(`${API_KEYS}/${keyId}`, { retry: 0 });
}

/**
 * Follows a change to which keys have access to `guildIds`: each guild's dashboard lists the keys with access to it,
 * under its own key, so everything cached about those guilds is marked stale.
 */
export function invalidateGuildsOfApiKey(queryClient: QueryClient, guildIds: readonly Snowflake[]) {
	for (const guildId of guildIds) {
		void queryClient.invalidateQueries({ queryKey: queryKeys.guild(guildId) });
	}
}

/** Gives a key access to a server, or takes it away. */
export async function setApiKeyGuildAccess(keyId: string, guildId: Snowflake, hasAccess: boolean) {
	await api(`${API_KEYS}/${keyId}/guilds/${guildId}`, { method: hasAccess ? "POST" : "DELETE" });
}
