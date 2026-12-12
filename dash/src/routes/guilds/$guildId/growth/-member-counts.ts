import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { integer, minValue, number, parse, pipe } from "valibot";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { assertGuildId, orGuildNotFound } from "@/routes/guilds/$guildId/-settings.ts";
import type { DatedCount, IsoDate } from "./-growth.ts";

const pageSchema = pipe(number(), integer(), minValue(1));

const getGuildMemberCounts = createServerFn()
	.validator((data: { guildId: string; page: number }) => ({
		guildId: data.guildId,
		page: parse(pageSchema, data.page),
	}))
	.handler(async ({ data: { guildId, page } }) => {
		assertGuildId(guildId);

		return orGuildNotFound(
			api.get(`guilds/${guildId}/member-counts`, { searchParams: { page } }).json<GuildMemberCountsPage>(),
		);
	});

/** A page of the guild's stored member counts, page 1 holding the newest, with the guild's live count on every page. */
export function guildMemberCountsQueryOptions(guildId: string, page: number) {
	return queryOptions({
		queryFn: async () => getGuildMemberCounts({ data: { guildId, page } }),
		queryKey: queryKeys.guildMemberCounts(guildId, page),
	});
}

export interface GuildMemberCountsPage {
	/** Whether the daily job records this guild. */
	tracking: "DISABLED" | "NOT_ENOUGH_MEMBERS" | "OK";
	/** How many members a guild needs for its counts to be recorded. */
	minMemberCount: number;
	memberCount: number;
	/** The average daily change `/predict` projects with, whatever the page. `null` with fewer than 3 changes. */
	averageDailyChange: number | null;
	/** How many days have a stored count, across every page. */
	totalDays: number;
	/** The oldest day with a stored count. */
	firstDate: IsoDate | null;
	/** This page's days, newest first, one per UTC day, dated the day the count was stored at 00:00 UTC. */
	counts: DatedCount[];
}
