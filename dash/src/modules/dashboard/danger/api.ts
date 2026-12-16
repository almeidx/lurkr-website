import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { parse } from "valibot";
import { type ActionResult, refusalAsData } from "@/lib/action-result.ts";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { assertGuildId } from "@/modules/dashboard/api.ts";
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
	.handler(async ({ data: guildId }) => {
		assertGuildId(guildId);

		try {
			return await api.get(`levels/${guildId}/export`).json<LevelingExport>();
		} catch (error) {
			if (!isHTTPError(error) || error.response.status !== 404) {
				console.error("Failed to fetch the leveling data export", error);
			}

			return null;
		}
	});

/**
 * The guild's leveling data export, or `null` if there is none or it can't be loaded: either way the page offers to
 * create one.
 */
export function levelingExportQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getLevelingExport({ data: guildId }),
		queryKey: [...queryKeys.guild(guildId), "leveling-export"] as const,
	});
}

/** Has the API build the guild's leveling data export, from the browser. */
export async function createLevelingExport(guildId: Snowflake) {
	await api.post(`levels/${guildId}/export`);
}
