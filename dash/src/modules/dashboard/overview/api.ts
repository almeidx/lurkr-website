import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { getGuildResource, guildKeys } from "@/modules/dashboard/api.ts";
import type { GuildOverview } from "@/modules/dashboard/overview/overview-statuses.ts";
import { Time } from "@/utils/time.ts";

const getGuildOverview = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => getGuildResource<GuildOverview>(guildId, "/overview"));

/** Whether each of the guild's systems is set up, which the API works out from the guild's settings. */
export function guildOverviewQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildOverview({ data: guildId }),
		queryKey: [...guildKeys.settings(guildId), "overview"] as const,
		staleTime: 30 * Time.Seconds,
	});
}
