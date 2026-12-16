import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { parse } from "valibot";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { ActionResult } from "@/modules/dashboard/api-types.ts";
import { assertGuildId } from "@/modules/dashboard/api.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";

export const resetGuildData = createServerFn({ method: "POST" })
	.validator((guildId: string) => parse(requiredSnowflake, guildId))
	.handler(async ({ data: guildId }): Promise<ActionResult> => {
		try {
			await api.delete(`guilds/${guildId}`);

			return { ok: true };
		} catch (error) {
			if (!isHTTPError(error)) {
				throw error;
			}

			console.error(`Failed to reset guild ${guildId} data:`, error.data);
			return { error: error.message, ok: false };
		}
	});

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
		queryKey: queryKeys.guildLevelingExport(guildId),
	});
}

export interface LevelingExport {
	url: string;
}
