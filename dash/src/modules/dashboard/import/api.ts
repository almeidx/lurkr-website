import { queryOptions, useIsMutating } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { parse } from "valibot";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { getOptionalLevelingResource } from "@/modules/dashboard/api.ts";
import { type GetImportStatusResponse, StartImportError } from "@/modules/dashboard/import/api-types.ts";
import { importBotDataSchema, type ImportValues } from "@/modules/dashboard/import/schema.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import type { Snowflake } from "@/utils/snowflake.ts";
import { Time } from "@/utils/time.ts";

const STATUS_POLL_INTERVAL = 5 * Time.Seconds;

export const importBotData = createServerFn({ method: "POST" })
	.validator((data: { guildId: string; values: ImportValues }) => ({
		guildId: parse(requiredSnowflake, data.guildId),
		options: parse(importBotDataSchema, data.values),
	}))
	.handler(async ({ data: { guildId, options } }) => {
		try {
			return await api.post(`levels/${guildId}/import`, { json: options }).json<{ id: string }>();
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
	.handler(async ({ data: guildId }) =>
		getOptionalLevelingResource<GetImportStatusResponse>(guildId, "import", "the leveling import status"),
	);

/**
 * The guild's latest leveling import, polled while it runs. A status that could not be read is `null` too: after an
 * import `started` from the page, it is polled until it shows up.
 */
export function importStatusQueryOptions(guildId: string, started = false) {
	return queryOptions({
		queryFn: async () => getImportStatus({ data: guildId }),
		queryKey: [...queryKeys.guild(guildId), "leveling-import"] as const,
		refetchInterval: ({ state: { data } }) =>
			(data ? data.completedAt === null : started) ? STATUS_POLL_INTERVAL : false,
	});
}

/**
 * Restores the levels in a Lurkr backup, uploaded from the browser. The response only arrives once the whole import
 * has run, which can outlast the default timeout.
 */
export async function importLurkrBackup(guildId: Snowflake, backup: File) {
	const body = new FormData();
	body.append("file", backup);

	return api.post(`levels/${guildId}/import/lurkr`, { body, timeout: false }).json<{ count: number }>();
}

/** The key of the mutation that uploads a guild's Lurkr backup. */
export function lurkrImportKey(guildId: Snowflake) {
	return [...queryKeys.guild(guildId), "lurkr-import"] as const;
}

export function useIsLurkrImportRunning(guildId: Snowflake) {
	return useIsMutating({ mutationKey: lurkrImportKey(guildId) }) > 0;
}
