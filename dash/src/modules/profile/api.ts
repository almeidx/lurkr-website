import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { ApiKeyPermission } from "@/modules/profile/api-types.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export type UserBackground =
	| { status: "set"; url: string }
	| { status: "none" }
	| { status: "blacklisted"; until: string };

const getUserBackground = createServerFn().handler(async (): Promise<UserBackground> => {
	try {
		const { url } = await api.get("users/@me/background").json<{ url: string }>();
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
		return { status: "none" };
	}
});

const getUserApiKeys = createServerFn().handler(async () => {
	const { keys } = await api.get("users/@me/keys").json<{ keys: ApiKey[] }>();
	return keys;
});

export function userBackgroundQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserBackground(),
		queryKey: [...queryKeys.currentUser(), "background"] as const,
	});
}

export function userApiKeysQueryOptions() {
	return queryOptions({
		queryFn: async () => getUserApiKeys(),
		queryKey: [...queryKeys.currentUser(), "keys"] as const,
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
