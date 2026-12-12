import {
	check,
	fallback,
	type GenericSchema,
	isoDate,
	object,
	optional,
	picklist,
	pipe,
	string,
	transform,
} from "valibot";
import { Time } from "@/utils/time.ts";

/** A UTC calendar day, `YYYY-MM-DD`. */
export type IsoDate = `${number}-${number}-${number}`;

/** One UTC day of a guild's history. */
export interface GrowthDay {
	date: IsoDate;
	/** Members at 00:00 UTC on this day. `null` when nothing was recorded. */
	count: number | null;
	/** How the count changed during this day: the next day's count, or the current count for today, minus `count`. */
	change: number | null;
}

/** A point of the member chart: a day's count at 00:00 UTC, or the current count. */
export type MemberCountPoint = GrowthDay | { count: number; date: "now" };

export const GROWTH_PRESETS = ["7d", "30d", "90d", "1y", "all"] as const;
export type GrowthPreset = (typeof GROWTH_PRESETS)[number];
const DEFAULT_GROWTH_PRESET = "30d" satisfies GrowthPreset;

const PRESET_DAYS: Record<Exclude<GrowthPreset, "all">, number> = { "1y": 365, "7d": 7, "30d": 30, "90d": 90 };

export type GrowthRange = { kind: "custom"; from: IsoDate; to: IsoDate } | { kind: "preset"; preset: GrowthPreset };

/** The first and last day of a range, both included. */
export interface DateSpan {
	from: IsoDate;
	to: IsoDate;
}

export interface GrowthSearch {
	from?: IsoDate | undefined;
	range?: GrowthPreset | undefined;
	to?: IsoDate | undefined;
}

export type Granularity = "day" | "month" | "week";

/** The changes of the days from `start` to `end` that fall in the range. `null` when none of them is known. */
export interface GrowthBucket {
	change: number | null;
	end: IsoDate;
	start: IsoDate;
}

export interface DatedCount {
	count: number;
	date: IsoDate;
}

export interface DatedChange {
	change: number;
	date: IsoDate;
}

export interface GrowthSummary {
	/** The count at 00:00 UTC of the range's first day, or of its first recorded day when that one is not. */
	baseline: DatedCount;
	/** The count at 00:00 UTC of the day after the range, or the current count when the range ends today. */
	end: { count: number; date: IsoDate | "now" };
	netChange: number;
	/** `null` when the range starts from 0 members. */
	percentChange: number | null;
	averagePerDay: number;
	bestDay: DatedChange | null;
	worstDay: DatedChange | null;
}

export function utcDay(timestamp: number): IsoDate {
	return new Date(timestamp).toISOString().slice(0, 10) as IsoDate;
}

export function addDays(date: IsoDate, days: number): IsoDate {
	return utcDay(Date.parse(date) + days * Time.Days);
}

/**
 * Every day from the first recorded one through `today`, each holding the count stored at its 00:00 UTC. A day's change
 * runs to the next day's count, or to the current count for today.
 */
export function buildGrowthDays(counts: readonly DatedCount[], memberCount: number, today: IsoDate): GrowthDay[] {
	const [first] = counts;
	if (!first) return [];

	const storedCounts = new Map(counts.map(({ count, date }) => [date, count]));
	const days: GrowthDay[] = [];
	let previous: GrowthDay | undefined;

	for (let date = first.date; date <= today; date = addDays(date, 1)) {
		const day: GrowthDay = { change: null, count: storedCounts.get(date) ?? null, date };
		if (previous?.count != null && day.count !== null) previous.change = day.count - previous.count;
		days.push(day);
		previous = day;
	}

	if (previous?.count != null) previous.change = memberCount - previous.count;

	return days;
}

/** The last day with a stored count. */
export function lastRecordedDay(days: readonly GrowthDay[]): IsoDate | null {
	return days.findLast(({ count }) => count !== null)?.date ?? null;
}

// `isoDate` accepts days such as February 31st
const isoDateSchema = pipe(
	string(),
	isoDate(),
	check((date) => !Number.isNaN(Date.parse(date)) && utcDay(Date.parse(date)) === date),
	transform((date) => date as IsoDate),
);

function searchParam<Output>(schema: GenericSchema<string, Output>) {
	// oxlint-disable-next-line unicorn/no-useless-undefined -- `fallback` needs the value an invalid param reads as
	return fallback(optional(schema), undefined);
}

/**
 * The search params of the growth page. A missing or invalid param reads as missing, a custom range needs both of its
 * days, and the default preset is left out of the URL. The router puts what this returns back into the URL, so it keeps
 * the URL's keys.
 */
export const growthSearchSchema = pipe(
	object({
		from: searchParam(isoDateSchema),
		range: searchParam(picklist(GROWTH_PRESETS)),
		to: searchParam(isoDateSchema),
	}),
	transform(({ from, range, to }): GrowthSearch => {
		if (from && to) {
			return from <= to ? { from, range: undefined, to } : { from: to, range: undefined, to: from };
		}

		return { from: undefined, range: range === DEFAULT_GROWTH_PRESET ? undefined : range, to: undefined };
	}),
);

export function growthRange({ from, range, to }: GrowthSearch): GrowthRange {
	return from && to ? { from, kind: "custom", to } : { kind: "preset", preset: range ?? DEFAULT_GROWTH_PRESET };
}

export function growthSearch(range: GrowthRange): GrowthSearch {
	return range.kind === "custom"
		? { from: range.from, range: undefined, to: range.to }
		: { from: undefined, range: range.preset === DEFAULT_GROWTH_PRESET ? undefined : range.preset, to: undefined };
}

/** The days `range` covers, within `bounds`. */
export function resolveRange(range: GrowthRange, bounds: DateSpan): DateSpan {
	const span: DateSpan =
		range.kind === "custom"
			? range
			: {
					from: range.preset === "all" ? bounds.from : addDays(bounds.to, 1 - PRESET_DAYS[range.preset]),
					to: bounds.to,
				};

	return { from: span.from < bounds.from ? bounds.from : span.from, to: span.to > bounds.to ? bounds.to : span.to };
}

/** How many days `span` covers, both ends included. */
export function spanLength({ from, to }: DateSpan) {
	return Math.round((Date.parse(to) - Date.parse(from)) / Time.Days) + 1;
}

export function filterDays(days: readonly GrowthDay[], { from, to }: DateSpan) {
	return days.filter(({ date }) => from <= date && date <= to);
}

/** How many stored days a page of the member counts route holds. */
export const MEMBER_COUNTS_PER_PAGE = 100;

/**
 * How many pages of member counts `range` needs, page 1 included. Pages run newest first, so they must reach back to the
 * range's first day: at most one stored day per day from it through today, and never more than `totalDays`.
 */
export function pagesNeeded(
	range: GrowthRange,
	{ firstDate, totalDays }: { firstDate: IsoDate | null; totalDays: number },
	today: IsoDate,
): number {
	if (!firstDate) return 1;

	const { from, to } = resolveRange(range, { from: firstDate, to: today });
	if (from > to) return 1;

	const storedDays = Math.min(totalDays, spanLength({ from, to: today }));
	return Math.max(1, Math.ceil(storedDays / MEMBER_COUNTS_PER_PAGE));
}

/**
 * The counts of `pages`, given in page order, oldest first. A day stored at 00:00 UTC between two page requests shifts
 * the later page by one, which repeats a day across them, so each day is kept once.
 */
export function mergeCountPages(pages: readonly (readonly DatedCount[])[]): DatedCount[] {
	const merged: DatedCount[] = [];

	for (let page = pages.length - 1; page >= 0; page--) {
		const counts = pages[page]!;

		for (let index = counts.length - 1; index >= 0; index--) {
			const count = counts[index]!;
			if (!merged.length || count.date > merged.at(-1)!.date) merged.push(count);
		}
	}

	return merged;
}

const LONGEST_RANGE_BY_DAY = 92;
const LONGEST_RANGE_BY_WEEK = 731;

export function granularityFor(dayCount: number): Granularity {
	if (dayCount <= LONGEST_RANGE_BY_DAY) return "day";
	if (dayCount <= LONGEST_RANGE_BY_WEEK) return "week";
	return "month";
}

function bucketStart(date: IsoDate, granularity: Granularity): IsoDate {
	switch (granularity) {
		case "day":
			return date;
		case "week":
			// ISO weeks start on Monday, and `getUTCDay` counts from Sunday
			return addDays(date, -((new Date(date).getUTCDay() + 6) % 7));
		case "month":
			return `${date.slice(0, 7)}-01` as IsoDate;
	}
}

/** The changes summed per day, week or month. A bucket's `start` and `end` are its first and last day in `days`. */
export function bucketChanges(days: readonly GrowthDay[], granularity: Granularity): GrowthBucket[] {
	const buckets: GrowthBucket[] = [];
	let currentStart: IsoDate | null = null;

	for (const { change, date } of days) {
		const start = bucketStart(date, granularity);
		const bucket = buckets.at(-1);

		if (bucket && start === currentStart) {
			bucket.end = date;
			if (change !== null) bucket.change = (bucket.change ?? 0) + change;
		} else {
			buckets.push({ change, end: date, start: date });
			currentStart = start;
		}
	}

	return buckets;
}

/**
 * The member chart's points: each day's count at 00:00 UTC, then the current count when the days run through `today`,
 * as `/membergraph` draws it.
 */
export function memberCountPoints(
	daysInRange: readonly GrowthDay[],
	memberCount: number,
	today: IsoDate,
): readonly MemberCountPoint[] {
	return daysInRange.at(-1)?.date === today ? [...daysInRange, { count: memberCount, date: "now" }] : daysInRange;
}

/**
 * What changed over the days of `span`, from the count at 00:00 UTC of its first day to the count after its last day.
 * `days` is the whole history through today, as `buildGrowthDays` returns it. `null` when the span holds no change to
 * measure.
 */
export function summarize(
	days: readonly GrowthDay[],
	{ from, to }: DateSpan,
	memberCount: number,
): GrowthSummary | null {
	const dayAfter = addDays(to, 1);
	let baseline: DatedCount | undefined;
	let end: GrowthSummary["end"] | undefined;
	let bestDay: DatedChange | null = null;
	let worstDay: DatedChange | null = null;

	for (const { change, count, date } of days) {
		if (date < from) continue;
		if (date > dayAfter) break;

		if (count !== null) {
			if (date <= to) baseline ??= { count, date };
			end = { count, date };
		}

		if (date <= to && change !== null) {
			if (!bestDay || change > bestDay.change) bestDay = { change, date };
			if (!worstDay || change < worstDay.change) worstDay = { change, date };
		}
	}

	const today = days.at(-1)?.date;
	if (to === today) end = { count: memberCount, date: "now" };
	if (!baseline || !end || !today) return null;

	// The current count closes today, as it does for the day's change
	const endDay = end.date === "now" ? addDays(today, 1) : end.date;
	const elapsedDays = Math.round((Date.parse(endDay) - Date.parse(baseline.date)) / Time.Days);
	if (elapsedDays === 0) return null;

	const netChange = end.count - baseline.count;

	return {
		averagePerDay: netChange / elapsedDays,
		baseline,
		bestDay,
		end,
		netChange,
		percentChange: baseline.count === 0 ? null : (netChange * 100) / baseline.count,
		worstDay,
	};
}
