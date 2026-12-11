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

export interface GrowthDay {
	date: IsoDate;
	/** Members at the end of the day, or right now for today. `null` when nothing was recorded. */
	count: number | null;
	/** `count` minus the previous day's. `null` when either is unknown. */
	change: number | null;
}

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
	/** The count the range starts from: the close of the day before its first change. */
	baseline: DatedCount;
	end: DatedCount;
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
 * Every day from the first recorded one through `today`. The daily job stores a row at 00:00 UTC, so a row dated D is
 * the count day D-1 closed with. Today's count is the live one.
 */
export function buildGrowthDays(counts: readonly DatedCount[], memberCount: number, today: IsoDate): GrowthDay[] {
	const [first] = counts;
	if (!first) return [];

	const closingCounts = new Map(counts.map(({ count, date }) => [addDays(date, -1), count]));
	const days: GrowthDay[] = [];
	let previous: number | null = null;

	for (let date = addDays(first.date, -1); date <= today; date = addDays(date, 1)) {
		const count = date === today ? memberCount : (closingCounts.get(date) ?? null);
		days.push({ change: count === null || previous === null ? null : count - previous, count, date });
		previous = count;
	}

	return days;
}

/** The last day the daily job recorded, so never today, whose count is the live one. */
export function lastRecordedDay(days: readonly GrowthDay[]): IsoDate | null {
	return days.findLast(({ count }, index) => count !== null && index < days.length - 1)?.date ?? null;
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

/** The days `range` covers, within the days that exist. `days` must not be empty. */
export function resolveRange(range: GrowthRange, days: readonly GrowthDay[]): DateSpan {
	const first = days[0]!.date;
	const last = days.at(-1)!.date;

	const span: DateSpan =
		range.kind === "custom"
			? range
			: { from: range.preset === "all" ? first : addDays(last, 1 - PRESET_DAYS[range.preset]), to: last };

	return { from: span.from < first ? first : span.from, to: span.to > last ? last : span.to };
}

export function filterDays(days: readonly GrowthDay[], { from, to }: DateSpan) {
	return days.filter(({ date }) => from <= date && date <= to);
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

/** What changed over `days`. `null` when they hold no change to measure. */
export function summarize(days: readonly GrowthDay[]): GrowthSummary | null {
	let first: GrowthDay | undefined;
	let last: GrowthDay | undefined;
	let bestDay: DatedChange | null = null;
	let worstDay: DatedChange | null = null;

	for (const day of days) {
		if (day.count !== null) {
			first ??= day;
			last = day;
		}

		if (day.change !== null) {
			if (!bestDay || day.change > bestDay.change) bestDay = { change: day.change, date: day.date };
			if (!worstDay || day.change < worstDay.change) worstDay = { change: day.change, date: day.date };
		}
	}

	if (first?.count == null || last?.count == null) return null;

	const baseline: DatedCount =
		first.change === null
			? { count: first.count, date: first.date }
			: { count: first.count - first.change, date: addDays(first.date, -1) };
	const end: DatedCount = { count: last.count, date: last.date };

	const elapsedDays = Math.round((Date.parse(end.date) - Date.parse(baseline.date)) / Time.Days);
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
