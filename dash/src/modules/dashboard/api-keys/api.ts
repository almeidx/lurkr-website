import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { ApiKeyPermission } from "@/modules/dashboard/api-types.ts";
import { assertGuildId, orGuildNotFound } from "@/modules/dashboard/api.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

const getGuildApiKeys = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => {
		assertGuildId(guildId);

		return orGuildNotFound(api.get(`guilds/${guildId}/keys`).json<{ keys: GuildApiKey[] }>());
	});

/** The API keys granted access to the guild. */
export function guildApiKeysQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildApiKeys({ data: guildId }),
		queryKey: queryKeys.guildApiKeys(guildId),
	});
}

export interface GuildApiKey {
	/** When the key was granted access to this guild. */
	accessGrantedAt: string;
	createdAt: string;
	id: string;
	lastUsedAt: string | null;
	name: string;
	permission: ApiKeyPermission;
	/** The key's owner. */
	userId: Snowflake;
}
