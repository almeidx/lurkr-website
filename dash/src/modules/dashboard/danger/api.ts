import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { parse } from "valibot";
import { type ActionResult, refusalAsData } from "@/lib/action-result.ts";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { getOptionalLevelingResource, optionalResource } from "@/modules/dashboard/api.ts";
import type { LevelingExport } from "@/modules/dashboard/danger/api-types.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

/** Deletes everything Lurkr stores about the guild. What is cached about it, its leaderboard included, is gone with it. */
export const resetGuildData = createServerFn({ method: "POST" })
	.validator((guildId: string) => parse(requiredSnowflake, guildId))
	.handler(async ({ data: guildId }): Promise<ActionResult> =>
		refusalAsData(
			`reset guild ${guildId} data`,
			api.delete(`guilds/${guildId}`).then(() => ({})),
		),
	);

const getLevelingExport = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) =>
		getOptionalLevelingResource<LevelingExport>(guildId, "export", "the leveling data export"),
	);

/** The guild's leveling data export. The page offers to create one when there is none, and when it could not be read. */
export function levelingExportQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => optionalResource(await getLevelingExport({ data: guildId })),
		queryKey: [...queryKeys.guild(guildId), "leveling-export"] as const,
	});
}

/** Has the API build the guild's leveling data export, from the browser. */
export async function createLevelingExport(guildId: Snowflake) {
	await api.post(`levels/${guildId}/export`);
}
