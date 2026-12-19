import { Alert, Button, Skeleton } from "@heroui/react";
import { lazy, type ReactNode, Suspense } from "react";
import { Separator } from "@/components/separator.tsx";
import { averageFormat, countFormat, formatDay, formatPercent } from "@/modules/dashboard/growth/format.ts";
import {
	bucketChanges,
	type DatedCount,
	type DateSpan,
	filterDays,
	type Granularity,
	granularityFor,
	type GrowthDay,
	type GrowthRange,
	type GrowthSummary,
	lastRecordedDay,
	memberCountPoints,
	resolveRange,
	spanLength,
	summarize,
} from "@/modules/dashboard/growth/growth.ts";
import { RangeFilter } from "@/modules/dashboard/growth/range-filter.tsx";
import { ChangeStat, Stat } from "@/modules/dashboard/growth/stat.tsx";
import { Section } from "@/modules/dashboard/section.tsx";

const MemberCountChart = lazy(async () =>
	import("@/modules/dashboard/growth/growth-charts.tsx").then((mod) => ({ default: mod.MemberCountChart })),
);
const GrowthChangeChart = lazy(async () =>
	import("@/modules/dashboard/growth/growth-charts.tsx").then((mod) => ({ default: mod.GrowthChangeChart })),
);

const CHANGE_TITLES: Record<Granularity, string> = {
	day: "Daily Change",
	month: "Monthly Change",
	week: "Weekly Change",
};

/** The range picker, the range's summary and its two charts, once the range's pages of counts are `ready`. */
export function GrowthHistory({
	bounds,
	days,
	memberCount,
	onRangeChange,
	onRetry,
	range,
	status,
}: GrowthHistoryProps) {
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
					changes={<Skeleton className="size-full rounded-field" />}
					granularity={granularity}
					members={<Skeleton className="size-full rounded-field" />}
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
const NO_DAILY_CHANGE = "No day-to-day change was recorded";

function RangeSummarySkeleton() {
	return (
		<dl aria-busy className="grid grid-cols-2 gap-6 lg:grid-cols-4">
			{SUMMARY_LABELS.map((label) => (
				<Stat
					detail={<Skeleton className="h-5 w-36 max-w-full rounded-lg" />}
					key={label}
					label={label}
					value={<Skeleton className="h-8 w-24 max-w-full rounded-lg" />}
				/>
			))}
		</dl>
	);
}

function RangeSummary({
	summary: { averagePerDay, baseline, bestDay, end, netChange, percentChange, worstDay },
}: {
	readonly summary: GrowthSummary;
}) {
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
				detail={bestDay ? formatDay(bestDay.date) : NO_DAILY_CHANGE}
				label="Best Day"
			/>
			<ChangeStat
				change={worstDay?.change ?? null}
				detail={worstDay ? formatDay(worstDay.date) : NO_DAILY_CHANGE}
				label="Worst Day"
			/>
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

function ChartFrame({ children }: { readonly children: ReactNode }) {
	return (
		<div className="h-72 min-w-0">
			<Suspense fallback={<div className="size-full rounded-field bg-surface-secondary" />}>{children}</Suspense>
		</div>
	);
}

interface GrowthHistoryProps {
	readonly bounds: DateSpan;
	readonly days: readonly GrowthDay[];
	readonly memberCount: number;
	onRangeChange(range: GrowthRange): void;
	onRetry(): void;
	readonly range: GrowthRange;
	/** Whether the pages of counts the range needs have loaded. */
	readonly status: "failed" | "loading" | "ready";
}

interface ChartSectionsProps {
	readonly changes: ReactNode;
	readonly granularity: Granularity;
	readonly members: ReactNode;
}
