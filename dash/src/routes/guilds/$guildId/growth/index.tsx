import { Alert, Button, Skeleton } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { useQueries, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import clsx from "clsx";
import { lazy, type ReactNode, Suspense } from "react";
import { DashboardPage } from "@/components/dashboard/DashboardPage.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { Separator } from "@/components/Separator.tsx";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { GuildError } from "@/routes/guilds/$guildId/-unknown-guild.tsx";
import { averageFormat, changeFormat, countFormat, formatDay, formatPercent } from "./-format.ts";
import {
	bucketChanges,
	buildGrowthDays,
	type DatedCount,
	type DateSpan,
	filterDays,
	type Granularity,
	granularityFor,
	type GrowthDay,
	type GrowthRange,
	growthRange,
	growthSearch,
	growthSearchSchema,
	type GrowthSummary,
	lastRecordedDay,
	memberCountPoints,
	mergeCountPages,
	pagesNeeded,
	resolveRange,
	spanLength,
	summarize,
	utcDay,
} from "./-growth.ts";
import { type GuildMemberCountsPage, guildMemberCountsQueryOptions } from "./-member-counts.ts";
import { RangeFilter } from "./-range-filter.tsx";

const MemberCountChart = lazy(async () =>
	import("./-growth-charts.tsx").then((mod) => ({ default: mod.MemberCountChart })),
);
const GrowthChangeChart = lazy(async () =>
	import("./-growth-charts.tsx").then((mod) => ({ default: mod.GrowthChangeChart })),
);

const linkClasses = linkVariants().base();

const CHANGE_TITLES: Record<Granularity, string> = {
	day: "Daily Change",
	month: "Monthly Change",
	week: "Weekly Change",
};

export const Route = createFileRoute("/guilds/$guildId/growth/")({
	component: Growth,
	errorComponent: GuildError,
	head: () => pageHead({ description: "See how your server's member count changes over time", title: "Member Growth" }),
	loader: ({ context, params }) => prefetch(context.queryClient, guildMemberCountsQueryOptions(params.guildId, 1)),
	pendingComponent: GrowthPending,
	validateSearch: growthSearchSchema,
});

function Growth() {
	const { guildId } = Route.useParams();
	const range = growthRange(Route.useSearch());
	const navigate = Route.useNavigate();
	const { data: firstPage, dataUpdatedAt } = useSuspenseQuery(guildMemberCountsQueryOptions(guildId, 1));
	// The server and the hydrating browser share `dataUpdatedAt`, so they agree on which day is today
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
	const status: HistoryStatus =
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
		<GrowthPage>
			<TrackingNotice guildId={guildId} memberCounts={firstPage} />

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
		</GrowthPage>
	);
}

function TrackingNotice({ guildId, memberCounts: { minMemberCount, tracking } }: TrackingNoticeProps) {
	switch (tracking) {
		case "OK":
			return null;
		case "DISABLED":
			return (
				<Alert status="warning">
					<Alert.Indicator />
					<Alert.Content>
						<Alert.Title>Member count tracking is off</Alert.Title>
						<Alert.Description>
							Lurkr only records this server's member count while tracking is on. Turn it on in{" "}
							<Link className={linkClasses} params={{ guildId }} to="/guilds/$guildId/miscellaneous">
								Miscellaneous
							</Link>
							.
						</Alert.Description>
					</Alert.Content>
				</Alert>
			);
		case "NOT_ENOUGH_MEMBERS":
			return (
				<Alert status="warning">
					<Alert.Indicator />
					<Alert.Content>
						<Alert.Title>This server is too small to track</Alert.Title>
						<Alert.Description>
							Lurkr records the member count of servers with at least {countFormat.format(minMemberCount)} members.
							Tracking starts once this server reaches it.
						</Alert.Description>
					</Alert.Content>
				</Alert>
			);
	}
}

function GrowthHistory({ bounds, days, memberCount, onRangeChange, onRetry, range, status }: GrowthHistoryProps) {
	const span = resolveRange(range, bounds);
	const granularity = granularityFor(spanLength(span));
	const outcome = status === "ready" ? summarize(days, span, memberCount) : null;
	const summary = outcome?.kind === "measured" ? outcome : null;
	const daysInRange = summary ? filterDays(days, span) : [];

	return (
		<>
			<Section name="Range">
				<RangeFilter bounds={bounds} onChange={onRangeChange} range={range} span={span} />

				<Separator />

				{status === "failed" && <PagesError onRetry={onRetry} />}
				{status === "loading" && <RangeSummarySkeleton />}
				{summary && <RangeSummary summary={summary} />}
				{outcome?.kind === "no-counts" && <NoCountsInRange days={days} />}
				{outcome?.kind === "no-later-count" && <NoLaterCount recorded={outcome.recorded} />}
			</Section>

			{status === "loading" && (
				<ChartSections
					changes={<Skeleton className="size-full rounded-2xl" />}
					granularity={granularity}
					members={<Skeleton className="size-full rounded-2xl" />}
				/>
			)}

			{summary && (
				<ChartSections
					changes={<GrowthChangeChart buckets={bucketChanges(daysInRange, granularity)} granularity={granularity} />}
					granularity={granularity}
					members={
						<MemberCountChart
							granularity={granularity}
							points={memberCountPoints(daysInRange, memberCount, bounds.to)}
						/>
					}
				/>
			)}
		</>
	);
}

function NoCountsInRange({ days }: { readonly days: readonly GrowthDay[] }) {
	const lastRecorded = lastRecordedDay(days);

	return (
		<p className="text-sm text-muted">
			No member counts were recorded in this range.
			{lastRecorded && ` The most recent one is from ${formatDay(lastRecorded)}.`}
		</p>
	);
}

function NoLaterCount({ recorded }: { readonly recorded: DatedCount }) {
	return (
		<p className="text-sm text-muted">
			Lurkr recorded {countFormat.format(recorded.count)} members on {formatDay(recorded.date)}, but no later count in
			or right after this range to compare it with.
		</p>
	);
}

function PagesError({ onRetry }: { onRetry(): void }) {
	return (
		<Alert status="danger">
			<Alert.Indicator />
			<Alert.Content>
				<Alert.Title>Some of this range's member counts could not be loaded</Alert.Title>
				<Alert.Description>The summary and the graphs need every day of the range.</Alert.Description>
				<Button className="mt-2 self-start" onPress={onRetry} size="sm" variant="danger">
					Try again
				</Button>
			</Alert.Content>
		</Alert>
	);
}

const SUMMARY_LABELS = ["Net Change", "Average per Day", "Best Day", "Worst Day"] as const;

function RangeSummarySkeleton() {
	return (
		<dl aria-busy className="grid grid-cols-2 gap-6 lg:grid-cols-4">
			{SUMMARY_LABELS.map((label) => (
				<div className="flex min-w-0 flex-col gap-1" key={label}>
					<dt className="text-sm text-muted">{label}</dt>
					<dd>
						<Skeleton className="h-8 w-24 max-w-full rounded-lg" />
					</dd>
					<dd>
						<Skeleton className="h-5 w-36 max-w-full rounded-lg" />
					</dd>
				</div>
			))}
		</dl>
	);
}

function ChartSections({ changes, granularity, members }: ChartSectionsProps) {
	return (
		<>
			<Section name="Members">
				<ChartFrame>{members}</ChartFrame>
			</Section>

			<Section name={CHANGE_TITLES[granularity]}>
				<ChartFrame>{changes}</ChartFrame>
			</Section>
		</>
	);
}

function RangeSummary({
	summary: { averagePerDay, baseline, bestDay, end, netChange, percentChange, worstDay },
}: RangeSummaryProps) {
	return (
		<dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
			<ChangeStat
				change={netChange}
				detail={`${percentChange === null ? "" : `${formatPercent(percentChange)}, `}${countFormat.format(baseline.count)} to ${countFormat.format(end.count)}`}
				label="Net Change"
			/>
			<Stat
				detail={`${formatDay(baseline.date)} to ${end.date === "now" ? "now" : formatDay(end.date)}`}
				label="Average per Day"
				value={averageFormat.format(averagePerDay)}
			/>
			<ChangeStat
				change={bestDay?.change ?? null}
				detail={bestDay && formatDay(bestDay.date)}
				label="Best Day"
				unknownDetail="No day-to-day change was recorded"
			/>
			<ChangeStat
				change={worstDay?.change ?? null}
				detail={worstDay && formatDay(worstDay.date)}
				label="Worst Day"
				unknownDetail="No day-to-day change was recorded"
			/>
		</dl>
	);
}

function ChangeStat({ change, detail, label, unknownDetail }: ChangeStatProps) {
	if (change === null) {
		return <Stat detail={unknownDetail} label={label} value="Unknown" />;
	}

	return (
		<Stat
			className={clsx(change > 0 && "text-success-soft-foreground", change < 0 && "text-danger-soft-foreground")}
			detail={detail}
			label={label}
			value={changeFormat.format(change)}
		/>
	);
}

function Stat({ className, detail, label, value }: StatProps) {
	return (
		<div className="flex min-w-0 flex-col gap-1">
			<dt className="text-sm text-muted">{label}</dt>
			<dd className={clsx("text-2xl font-semibold tabular-nums", className)}>{value}</dd>
			{detail && <dd className="text-sm text-muted">{detail}</dd>}
		</div>
	);
}

function ChartFrame({ children }: { readonly children: ReactNode }) {
	return (
		<div className="h-72 min-w-0">
			<Suspense fallback={<div className="size-full rounded-2xl bg-surface-secondary" />}>{children}</Suspense>
		</div>
	);
}

function GrowthPending() {
	return (
		<GrowthPage>
			<div aria-busy className="flex flex-col gap-4">
				<Skeleton className="h-36 w-full rounded-3xl" />
				<Skeleton className="h-80 w-full rounded-3xl" />
				<Skeleton className="h-96 w-full rounded-3xl" />
			</div>
		</GrowthPage>
	);
}

function GrowthPage({ children }: { readonly children: ReactNode }) {
	return (
		<DashboardPage
			description="How your server's member count changes over time. Lurkr records it every day at 00:00 UTC and shows each count on the day it was recorded."
			title="Member Growth"
		>
			<div className="mb-12 flex flex-col gap-4">{children}</div>
		</DashboardPage>
	);
}

type HistoryStatus = "failed" | "loading" | "ready";

interface TrackingNoticeProps {
	readonly guildId: string;
	readonly memberCounts: GuildMemberCountsPage;
}

interface GrowthHistoryProps {
	readonly bounds: DateSpan;
	readonly days: readonly GrowthDay[];
	readonly memberCount: number;
	onRangeChange(range: GrowthRange): void;
	onRetry(): void;
	readonly range: GrowthRange;
	readonly status: HistoryStatus;
}

interface ChartSectionsProps {
	readonly changes: ReactNode;
	readonly granularity: Granularity;
	readonly members: ReactNode;
}

interface RangeSummaryProps {
	readonly summary: GrowthSummary;
}

interface ChangeStatProps {
	readonly change: number | null;
	readonly detail: string | null;
	readonly label: string;
	readonly unknownDetail?: string;
}

interface StatProps {
	readonly className?: string | undefined;
	readonly detail?: string | null | undefined;
	readonly label: string;
	readonly value: string;
}
