import { queryOptions } from "@tanstack/react-query";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { getOptionalLevelingResource } from "@/modules/dashboard/api.ts";
import type { LevelingExport } from "@/modules/dashboard/danger/api-types.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

/** Deletes everything Lurkr stores about the guild. What is cached about it, its leaderboard included, is gone with it. */
export async function resetGuildData(guildId: Snowflake) {
	await api.delete(`guilds/${guildId}`);
}

/** What the API answers with for a guild whose leveling system is off, which leaves nothing to export. */
const LEVELING_DISABLED_STATUS = 400;

/** The guild's leveling data export. The page offers to create one when there is none, and when it could not be read. */
export function levelingExportQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () =>
			getOptionalLevelingResource<LevelingExport>(
				guildId,
				"export",
				"the leveling data export",
				LEVELING_DISABLED_STATUS,
			),
		queryKey: [...queryKeys.guild(guildId), "leveling-export"] as const,
	});
}

/** Has the API build the guild's leveling data export. */
export async function createLevelingExport(guildId: Snowflake) {
	await api.post(`levels/${guildId}/export`);
}
