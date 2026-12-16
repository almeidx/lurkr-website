import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { parse } from "valibot";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { assertGuildId } from "@/modules/dashboard/api.ts";
import type { LevelingImportBot, LevelingImportError } from "@/modules/dashboard/import/api-types.ts";
import { importBotDataSchema, type ImportValues } from "@/modules/dashboard/import/schema.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import { Time } from "@/utils/time.ts";

export const StartImportError = {
	RateLimited: 0,
	Unknown: 1,
} as const;

export type StartImportError = (typeof StartImportError)[keyof typeof StartImportError];

export interface StartLevelingImportResult {
	id: string;
}

export const importBotData = createServerFn({ method: "POST" })
	.validator((data: { guildId: string; values: ImportValues }) => ({
		guildId: parse(requiredSnowflake, data.guildId),
		options: parse(importBotDataSchema, data.values),
	}))
	.handler(async ({ data: { guildId, options } }) => {
		try {
			return await api.post(`levels/${guildId}/import`, { json: options }).json<StartLevelingImportResult>();
		} catch (error) {
			if (isHTTPError(error)) {
				if (error.response.status === 429) {
					return { error: StartImportError.RateLimited };
				}

				console.error("Failed to start leveling import", error.response.status, error.data);
			} else {
				console.error("Failed to start leveling import", error);
			}

			return { error: StartImportError.Unknown };
		}
	});

/**
 * The guild's latest leveling import, or `null` if there is none or it can't be loaded. The status is secondary to
 * the import form, so a failure only hides it.
 */
const getImportStatus = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => {
		assertGuildId(guildId);

		try {
			return await api.get(`levels/${guildId}/import`).json<GetImportStatusResponse>();
		} catch (error) {
			if (!isHTTPError(error) || error.response.status !== 404) {
				console.error("Failed to fetch the leveling import status", error);
			}

			return null;
		}
	});

/** The guild's latest leveling import, polled while it runs. */
export function importStatusQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getImportStatus({ data: guildId }),
		queryKey: [...queryKeys.guild(guildId), "leveling-import"] as const,
		refetchInterval: (query) => (query.state.data?.completedAt === null ? 5 * Time.Seconds : false),
	});
}

export interface GetImportStatusResponse {
	createdAt: string;
	updatedAt: string;
	completedAt: string | null;
	progress: number;
	rewardsCount: number;
	bot: LevelingImportBot;
	error: LevelingImportError | null;
}
