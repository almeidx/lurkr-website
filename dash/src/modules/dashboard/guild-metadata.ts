import { queryOptions } from "@tanstack/react-query";
import { isNotFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { GuildMetadata } from "@/modules/dashboard/api-types.ts";
import { assertGuildId, orGuildNotFound } from "@/modules/dashboard/api.ts";

// A failure here would be caught above the dashboard, so the layout handles its own failures: all but the guild not
// existing or not being the user's to configure, which is a 404 for every page of the dashboard.
const getGuildMetadata = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => {
		assertGuildId(guildId);

		try {
			return await orGuildNotFound(api.get(`guilds/${guildId}/metadata`).json<GuildMetadata>());
		} catch (error) {
			if (isNotFound(error)) {
				throw error;
			}

			console.error("Failed to fetch guild metadata", error);
			return null;
		}
	});

/**
 * The guild of a dashboard: its name, icon and premium status, or `null` when they failed to load. The layout waits for
 * it, which makes an unknown guild a 404, and the server pickers read it.
 */
export function guildMetadataQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildMetadata({ data: guildId }),
		queryKey: queryKeys.guildMetadata(guildId),
	});
}
