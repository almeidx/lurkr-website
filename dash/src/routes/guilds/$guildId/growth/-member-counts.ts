import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { assertGuildId, orGuildNotFound } from "@/routes/guilds/$guildId/-settings.ts";
import type { DatedCount } from "./-growth.ts";

const getGuildMemberCounts = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => {
		assertGuildId(guildId);

		return orGuildNotFound(api.get(`guilds/${guildId}/member-counts`).json<GuildMemberCounts>());
	});

/** The guild's stored member counts and its live one. The page filters them by date, so one query serves every range. */
export function guildMemberCountsQueryOptions(guildId: string) {
	return queryOptions({
		queryFn: async () => getGuildMemberCounts({ data: guildId }),
		queryKey: queryKeys.guildMemberCounts(guildId),
	});
}

export interface GuildMemberCounts {
	/** Whether the daily job records this guild. */
	tracking: "DISABLED" | "NOT_ENOUGH_MEMBERS" | "OK";
	/** How many members a guild needs for its counts to be recorded. */
	minMemberCount: number;
	memberCount: number;
	/** Every stored count, oldest first, at most one per UTC day. A row stored on day D is day D-1's closing count. */
	counts: DatedCount[];
	/** The average daily change `/predict` projects with. `null` with fewer than 3 changes. */
	averageDailyChange: number | null;
}
