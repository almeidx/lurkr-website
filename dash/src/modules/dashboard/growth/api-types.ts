import type { DatedCount, IsoDate } from "@/modules/dashboard/growth/growth.ts";

/** Whether the daily job records a guild's member count. */
export type MemberCountTracking = "DISABLED" | "NOT_ENOUGH_MEMBERS" | "OK";

export interface GuildMemberCountsPage {
	tracking: MemberCountTracking;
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
