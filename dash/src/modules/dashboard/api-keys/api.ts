import { queryOptions } from "@tanstack/react-query";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { GuildApiKey } from "@/modules/dashboard/api-keys/api-types.ts";
import { getGuildResource } from "@/modules/dashboard/api.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

/** The API keys granted access to the guild. */
export function guildApiKeysQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildResource<{ keys: GuildApiKey[] }>(guildId, "/keys"),
		queryKey: [...queryKeys.guild(guildId), "api-keys"] as const,
	});
}

/** Takes a key's access to the guild away. The key itself is not deleted. */
export async function revokeGuildApiKey(guildId: Snowflake, keyId: string) {
	await api.delete(`guilds/${guildId}/keys/${keyId}`);
}
