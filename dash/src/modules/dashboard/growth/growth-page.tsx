import { Skeleton } from "@heroui/react";
import { useQueries, useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { DashboardPage, DashboardPageBody } from "@/modules/dashboard/dashboard-page.tsx";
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
	const { data: firstPage, dataUpdatedAt } = useSuspenseQuery(guildMemberCountsQueryOptions(guildId, 1));
	// The day `memberCount` was read on
	const today = utcDay(dataUpdatedAt);

	const newestDay = firstPage.counts[0]?.date;
	const olderPages = useQueries({
		queries: newestDay
			? Array.from({ length: pagesNeeded(range, firstPage, today) - 1 }, (_, index) =>
					guildMemberCountsQueryOptions(guildId, index + 2, newestDay),
				)
			: [],
	});
	const missingPages = olderPages.filter(({ data }) => !data);
	const status =
		missingPages.length === 0
			? "ready"
			: missingPages.some(({ isError, isFetching }) => isError && !isFetching)
				? "failed"
				: "loading";

	const days = buildGrowthDays(
		mergeCountPages([firstPage.counts, ...olderPages.map(({ data }) => data?.counts ?? [])]),
		firstPage.memberCount,
		today,
	);
	const todayChange = days.at(-1)?.change ?? null;

	function selectRange(next: GrowthRange) {
		void navigate({ replace: true, resetScroll: false, search: growthSearch(next), to: "." });
	}

	function retryPages() {
		for (const page of missingPages) {
			if (page.isError) void page.refetch();
		}
	}

	return (
		<GrowthFrame>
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
					status={status}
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
		</GrowthFrame>
	);
}

export function GrowthPageSkeleton() {
	return (
		<GrowthFrame>
			<div aria-busy className="flex flex-col gap-4">
				<Skeleton className="h-9 w-68 max-w-full rounded-2xl" />
				<Skeleton className="h-36 w-full rounded-3xl" />
				<Skeleton className="h-80 w-full rounded-3xl" />
				<Skeleton className="h-96 w-full rounded-3xl" />
			</div>
		</GrowthFrame>
	);
}

function GrowthFrame({ children }: { readonly children: ReactNode }) {
	return (
		<DashboardPage
			description="How your server's member count changes over time. Lurkr records it every day at 00:00 UTC and shows each count on the day it was recorded."
			section="growth"
		>
			<DashboardPageBody>{children}</DashboardPageBody>
		</DashboardPage>
	);
}

interface GrowthPageProps {
	readonly guildId: string;
	/** The route's search params, as `growthSearchSchema` reads them. */
	readonly search: GrowthSearch;
}
