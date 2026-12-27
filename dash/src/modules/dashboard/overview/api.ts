import { queryOptions } from "@tanstack/react-query";
import { getGuildResource, guildKeys } from "@/modules/dashboard/api.ts";
import type { GuildOverview } from "@/modules/dashboard/overview/api-types.ts";
import { Time } from "@/utils/time.ts";

/** Whether each of the guild's systems is set up, which the API works out from the guild's settings. */
export function guildOverviewQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildResource<GuildOverview>(guildId, "/overview"),
		queryKey: [...guildKeys.settings(guildId), "overview"] as const,
		staleTime: 30 * Time.Seconds,
	});
}
