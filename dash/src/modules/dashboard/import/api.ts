import { queryOptions, useIsMutating } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { isHTTPError } from "ky";
import { parse } from "valibot";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { getOptionalLevelingResource, optionalResource, type OptionalResource } from "@/modules/dashboard/api.ts";
import {
	type GetImportStatusResponse,
	StartImportError,
	type StartImportOutcome,
} from "@/modules/dashboard/import/api-types.ts";
import {
	botImportState,
	type ImportStart,
	isImportPolled,
	isKnownImportKept,
} from "@/modules/dashboard/import/bot-import-state.ts";
import { importBotDataSchema, type ImportValues } from "@/modules/dashboard/import/schema.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import type { Snowflake } from "@/utils/snowflake.ts";
import { Time } from "@/utils/time.ts";

const STATUS_POLL_INTERVAL = 5 * Time.Seconds;

const importBotData = createServerFn({ method: "POST" })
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

/** Starts an import of the levels from another bot. The server answers with the API's response, or why it failed. */
export async function startBotImport(guildId: Snowflake, values: ImportValues): Promise<StartImportOutcome> {
	const result = await importBotData({ data: { guildId, values } });

	if (!("error" in result)) {
		return "started";
	}

	return result.error === StartImportError.RateLimited ? "rateLimited" : "failed";
}

/** The guild's latest leveling import. */
const getImportStatus = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) =>
		getOptionalLevelingResource<GetImportStatusResponse>(guildId, "import", "the leveling import status"),
	);

/**
 * The guild's latest leveling import, polled while it runs. From a `start` on the page, it is also polled until it
 * shows up, and after a read that failed until one succeeds.
 */
export function importStatusQueryOptions(guildId: string, start: ImportStart = null) {
	return queryOptions({
		queryFn: async ({ client, queryKey }) => {
			const latest = optionalResource(await getImportStatus({ data: guildId }));
			const known = client.getQueryData<OptionalResource<GetImportStatusResponse>>(queryKey);

			// The query keeps its data when a read throws
			if (isKnownImportKept(latest, known)) {
				throw new Error("Failed to read the leveling import status");
			}

			return latest;
		},
		queryKey: [...queryKeys.guild(guildId), "leveling-import"] as const,
		refetchInterval: ({ state: { data, dataUpdatedAt, status } }) =>
			data !== undefined && isImportPolled(botImportState(start, data, dataUpdatedAt), status === "error")
				? STATUS_POLL_INTERVAL
				: false,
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
