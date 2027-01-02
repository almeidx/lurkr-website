import { useQueries, type UseQueryResult, useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { DashboardPage, DashboardPageBody } from "@/modules/dashboard/dashboard-page.tsx";
import type { GuildMemberCountsPage } from "@/modules/dashboard/growth/api-types.ts";
import { guildMemberCountsQueryOptions } from "@/modules/dashboard/growth/api.ts";
import { countFormat } from "@/modules/dashboard/growth/format.ts";
import { GrowthHistory } from "@/modules/dashboard/growth/growth-history.tsx";
import {
	buildGrowthDays,
	type GrowthRange,
	growthRange,
	type GrowthSearch,
	growthSearch,
	mergeCountPages,
	pagesNeeded,
	utcDay,
} from "@/modules/dashboard/growth/growth.ts";
import { PredictionSection } from "@/modules/dashboard/growth/prediction-section.tsx";
import { ChangeStat, Stat } from "@/modules/dashboard/growth/stat.tsx";
import { Tracking } from "@/modules/dashboard/growth/tracking.tsx";
import { Section } from "@/modules/dashboard/section.tsx";

export function GrowthPage({ guildId, search }: GrowthPageProps) {
	const range = growthRange(search);
	const navigate = useNavigate({ from: "/guilds/$guildId/growth/" });
	const { firstPage, olderPages, today } = useMemberCounts(guildId, range);

	const days = buildGrowthDays(mergeCountPages([firstPage.counts, ...olderPages.counts]), firstPage.memberCount, today);
	const todayChange = days.at(-1)?.change ?? null;

	function selectRange(next: GrowthRange) {
		void navigate({ replace: true, resetScroll: false, search: growthSearch(next), to: "." });
	}

	function retryPages() {
		for (const retry of olderPages.retries) void retry();
	}

	return (
		<DashboardPage section="growth">
			<DashboardPageBody>
				<Tracking guildId={guildId} memberCounts={firstPage} />

				<Section>
					<dl className="grid grid-cols-2 gap-6 sm:max-w-md">
						<Stat label="Members" value={countFormat.format(firstPage.memberCount)} />
						{todayChange !== null && <ChangeStat change={todayChange} detail="Since 00:00 UTC" label="Today" />}
					</dl>
				</Section>

				{firstPage.firstDate && firstPage.totalDays > 1 ? (
					<GrowthHistory
						bounds={{ from: firstPage.firstDate, to: today }}
						days={days}
						memberCount={firstPage.memberCount}
						onRangeChange={selectRange}
						onRetry={retryPages}
						range={range}
						status={olderPages.status}
					/>
				) : (
					<Section>
						<p className="text-sm text-muted">
							{firstPage.totalDays
								? "Lurkr has recorded one day so far. The graphs start after the next count, at 00:00 UTC."
								: "Lurkr has not recorded this server's member count yet. It records it every day at 00:00 UTC while tracking is on."}
						</p>
					</Section>
				)}

				<PredictionSection memberCounts={firstPage} today={today} />
			</DashboardPageBody>
		</DashboardPage>
	);
}

/**
 * The pages of member counts that `range` needs. The charts redraw for every new array of days, equal or not, so a
 * refetch that finds the same counts has to leave the page with the same `days`. React Compiler caches those only with
 * the queries in a hook of their own: it can't cache a computation that a hook call is in the middle of.
 */
function useMemberCounts(guildId: string, range: GrowthRange) {
	const { data: firstPage, dataUpdatedAt } = useSuspenseQuery(guildMemberCountsQueryOptions(guildId, 1));
	// The day `memberCount` was read on
	const today = utcDay(dataUpdatedAt);

	const newestDay = firstPage.counts[0]?.date;
	const olderPages = useQueries({
		combine: combineOlderPages,
		queries: newestDay
			? Array.from({ length: pagesNeeded(range, firstPage, today) - 1 }, (_, index) =>
					guildMemberCountsQueryOptions(guildId, index + 2, newestDay),
				)
			: [],
	});

	return { firstPage, olderPages, today };
}

/** The older pages as the page uses them. `useQueries` keeps the parts of the last result that are equal. */
function combineOlderPages(pages: readonly UseQueryResult<GuildMemberCountsPage>[]) {
	const missing = pages.filter(({ data }) => !data);
	const status =
		missing.length === 0
			? "ready"
			: missing.some(({ isError, isFetching }) => isError && !isFetching)
				? "failed"
				: "loading";

	return {
		counts: pages.map(({ data }) => data?.counts ?? []),
		retries: missing.filter(({ isError }) => isError).map(({ refetch }) => refetch),
		status,
	} as const;
}

interface GrowthPageProps {
	readonly guildId: string;
	/** The route's search params, as `growthSearchSchema` reads them. */
	readonly search: GrowthSearch;
}
