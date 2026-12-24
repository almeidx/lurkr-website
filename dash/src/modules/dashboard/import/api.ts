import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { parse } from "valibot";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { getOptionalLevelingResource } from "@/modules/dashboard/api.ts";
import type { GetImportStatusResponse, StartImportOutcome } from "@/modules/dashboard/import/api-types.ts";
import { botImportState, isImportPolled } from "@/modules/dashboard/import/bot-import-state.ts";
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
	.handler(async ({ data: { guildId, options } }): Promise<StartImportOutcome> => {
		try {
			await api.post(`levels/${guildId}/import`, { json: options });
			return "started";
		} catch (error) {
			if (isHTTPError(error)) {
				if (error.response.status === 429) {
					return "rateLimited";
				}

				console.error("Failed to start leveling import", error.response.status, error.data);
			} else {
				console.error("Failed to start leveling import", error);
			}

			return "failed";
		}
	});

/**
 * The guild's latest leveling import. The status is secondary to the import form, so a failure to read it only hides
 * it.
 */
const getImportStatus = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) =>
		getOptionalLevelingResource<GetImportStatusResponse>(guildId, "import", "the leveling import status"),
	);

/**
 * The guild's latest leveling import, polled while it runs. After a `start` from the page that went through, it is also
 * polled until it shows up, whether there was none yet or it could not be read.
 */
export function importStatusQueryOptions(guildId: string, start: StartImportOutcome | null = null) {
	return queryOptions({
		queryFn: async () => getImportStatus({ data: guildId }),
		queryKey: [...queryKeys.guild(guildId), "leveling-import"] as const,
		refetchInterval: ({ state: { data, dataUpdatedAt } }) =>
			data && isImportPolled(botImportState(start, data, dataUpdatedAt)) ? STATUS_POLL_INTERVAL : false,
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
