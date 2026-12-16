import { parse } from "valibot";
import { describe, expect, it } from "vitest";
import {
	addDays,
	bucketChanges,
	buildGrowthDays,
	type DatedCount,
	filterDays,
	granularityFor,
	type GrowthDay,
	growthRange,
	growthSearch,
	growthSearchSchema,
	type IsoDate,
	lastRecordedDay,
	memberCountPoints,
	mergeCountPages,
	pagesNeeded,
	resolveRange,
	summarize,
} from "../../../../src/modules/dashboard/growth/growth.ts";

function day(date: IsoDate, count: number | null, change: number | null): GrowthDay {
	return { change, count, date };
}

describe("buildGrowthDays", () => {
	it("puts each stored count on the day it was stored, with the change to the next count or to now", () => {
		const counts = [
			{ count: 100, date: "2026-03-01" as const },
			{ count: 104, date: "2026-03-02" as const },
			{ count: 110, date: "2026-03-03" as const },
		];

		expect(buildGrowthDays(counts, 113, "2026-03-03")).toEqual([
			day("2026-03-01", 100, 4),
			day("2026-03-02", 104, 6),
			day("2026-03-03", 110, 3),
		]);
	});

	it("keeps unrecorded days empty, and never measures a change across them", () => {
		const counts = [
			{ count: 100, date: "2026-03-01" as const },
			{ count: 90, date: "2026-03-04" as const },
			{ count: 93, date: "2026-03-05" as const },
		];

		expect(buildGrowthDays(counts, 95, "2026-03-05")).toEqual([
			day("2026-03-01", 100, null),
			day("2026-03-02", null, null),
			day("2026-03-03", null, null),
			day("2026-03-04", 90, 3),
			day("2026-03-05", 93, 2),
		]);
	});

	it("runs through today, which has no change when nothing was stored at its 00:00 UTC", () => {
		const days = buildGrowthDays([{ count: 50, date: "2026-03-02" }], 52, "2026-03-04");

		expect(days).toEqual([day("2026-03-02", 50, null), day("2026-03-03", null, null), day("2026-03-04", null, null)]);
	});

	it("has no days without a stored row", () => {
		expect(buildGrowthDays([], 1_000, "2026-03-04")).toEqual([]);
	});
});

describe("lastRecordedDay", () => {
	it("is the day of the last stored count, however long ago", () => {
		const counts = [
			{ count: 100, date: "2026-03-02" as const },
			{ count: 104, date: "2026-03-03" as const },
		];

		expect(lastRecordedDay(buildGrowthDays(counts, 110, "2026-04-20"))).toBe("2026-03-03");
	});

	it("is today when a count was stored at 00:00 UTC today", () => {
		const counts = [
			{ count: 100, date: "2026-03-02" as const },
			{ count: 104, date: "2026-03-03" as const },
		];

		expect(lastRecordedDay(buildGrowthDays(counts, 110, "2026-03-03"))).toBe("2026-03-03");
	});

	it("is unknown without days", () => {
		expect(lastRecordedDay([])).toBeNull();
	});
});

describe("growthSearchSchema", () => {
	const search = (input: Record<string, unknown>) => growthRange(parse(growthSearchSchema, input));

	it("reads missing and invalid params as the default preset", () => {
		expect(search({})).toEqual({ kind: "preset", preset: "30d" });
		expect(search({ range: "2w" })).toEqual({ kind: "preset", preset: "30d" });
		expect(search({ range: 7 })).toEqual({ kind: "preset", preset: "30d" });
	});

	it("reads a preset", () => {
		expect(search({ range: "1y" })).toEqual({ kind: "preset", preset: "1y" });
	});

	it("leaves the default preset out of the URL", () => {
		expect(parse(growthSearchSchema, { range: "30d" })).toEqual({ from: undefined, range: undefined, to: undefined });
		expect(growthSearch({ kind: "preset", preset: "30d" })).toEqual({
			from: undefined,
			range: undefined,
			to: undefined,
		});
		expect(growthSearch({ kind: "preset", preset: "all" })).toEqual({ from: undefined, range: "all", to: undefined });
	});

	it("reads a custom range, in order", () => {
		expect(search({ from: "2026-01-01", to: "2026-02-01" })).toEqual({
			from: "2026-01-01",
			kind: "custom",
			to: "2026-02-01",
		});
		expect(search({ from: "2026-02-01", range: "7d", to: "2026-01-01" })).toEqual({
			from: "2026-01-01",
			kind: "custom",
			to: "2026-02-01",
		});
	});

	it("drops a custom range missing a day or holding a day that does not exist", () => {
		expect(parse(growthSearchSchema, { from: "2026-01-01", range: "7d" })).toEqual({
			from: undefined,
			range: "7d",
			to: undefined,
		});
		expect(search({ from: "2026-02-30", to: "2026-03-10" })).toEqual({ kind: "preset", preset: "30d" });
		expect(search({ from: "2026-1-1", to: "2026-03-10" })).toEqual({ kind: "preset", preset: "30d" });
	});
});

describe("resolveRange and filterDays", () => {
	const firstDay = "2026-01-01";
	const lastDay = "2026-03-31";
	const counts: DatedCount[] = [];
	for (let date: IsoDate = firstDay; date <= lastDay; date = addDays(date, 1)) {
		counts.push({ count: 1_000 + counts.length, date });
	}
	const days = buildGrowthDays(counts, 2_000, lastDay);
	const bounds = { from: firstDay, to: lastDay } as const;

	it("ends a preset today and counts today among its days", () => {
		const span = resolveRange({ kind: "preset", preset: "7d" }, bounds);
		const inRange = filterDays(days, span);

		expect(span).toEqual({ from: "2026-03-25", to: lastDay });
		expect(inRange).toHaveLength(7);
		expect(inRange[0]!.date).toBe("2026-03-25");
		expect(inRange.at(-1)!.date).toBe(lastDay);
	});

	it("starts a preset longer than the history at the first day", () => {
		expect(resolveRange({ kind: "preset", preset: "1y" }, bounds)).toEqual({ from: firstDay, to: lastDay });
		expect(resolveRange({ kind: "preset", preset: "all" }, bounds)).toEqual({ from: firstDay, to: lastDay });
	});

	it("keeps both edges of a custom range", () => {
		const inRange = filterDays(days, resolveRange({ from: "2026-02-10", kind: "custom", to: "2026-02-12" }, bounds));

		expect(inRange.map(({ date }) => date)).toEqual(["2026-02-10", "2026-02-11", "2026-02-12"]);
	});

	it("bounds a custom range to the days that exist", () => {
		expect(resolveRange({ from: "2025-06-01", kind: "custom", to: "2027-01-01" }, bounds)).toEqual({
			from: firstDay,
			to: lastDay,
		});
	});

	it("finds no days in a custom range outside the history", () => {
		const span = resolveRange({ from: "2025-06-01", kind: "custom", to: "2025-07-01" }, bounds);

		expect(filterDays(days, span)).toEqual([]);
	});
});

describe("pagesNeeded", () => {
	const today = "2026-12-12";
	const longHistory = { firstDate: "2024-01-01", totalDays: 901 } as const;

	it("needs only page 1 for the presets up to 90 days", () => {
		expect(pagesNeeded({ kind: "preset", preset: "7d" }, longHistory, today)).toBe(1);
		expect(pagesNeeded({ kind: "preset", preset: "30d" }, longHistory, today)).toBe(1);
		expect(pagesNeeded({ kind: "preset", preset: "90d" }, longHistory, today)).toBe(1);
	});

	it("needs a page per 100 days from the range's first day through today", () => {
		expect(pagesNeeded({ kind: "preset", preset: "1y" }, longHistory, today)).toBe(4);
		expect(pagesNeeded({ from: addDays(today, -99), kind: "custom", to: today }, longHistory, today)).toBe(1);
		expect(pagesNeeded({ from: addDays(today, -100), kind: "custom", to: today }, longHistory, today)).toBe(2);
	});

	it("reaches back to the first day of a custom range that ended long ago", () => {
		expect(pagesNeeded({ from: "2026-01-01", kind: "custom", to: "2026-01-31" }, longHistory, today)).toBe(4);
	});

	it("needs every page for all time", () => {
		expect(pagesNeeded({ kind: "preset", preset: "all" }, longHistory, today)).toBe(10);
	});

	it("needs no more pages than the stored days fill", () => {
		const shortHistory = { firstDate: addDays(today, -49), totalDays: 50 };
		const gappyHistory = { firstDate: "2024-01-01", totalDays: 120 } as const;

		expect(pagesNeeded({ kind: "preset", preset: "1y" }, shortHistory, today)).toBe(1);
		expect(pagesNeeded({ kind: "preset", preset: "all" }, shortHistory, today)).toBe(1);
		expect(pagesNeeded({ kind: "preset", preset: "1y" }, gappyHistory, today)).toBe(2);
		expect(pagesNeeded({ kind: "preset", preset: "all" }, gappyHistory, today)).toBe(2);
	});

	it("needs only page 1 without history, or for a range before it", () => {
		expect(pagesNeeded({ kind: "preset", preset: "all" }, { firstDate: null, totalDays: 0 }, today)).toBe(1);
		expect(pagesNeeded({ from: "2023-01-01", kind: "custom", to: "2023-02-01" }, longHistory, today)).toBe(1);
	});
});

describe("mergeCountPages", () => {
	const count = (date: IsoDate, value: number): DatedCount => ({ count: value, date });

	it("puts the days of newest-first pages oldest first", () => {
		expect(
			mergeCountPages([
				[count("2026-12-12", 50), count("2026-12-11", 48)],
				[count("2026-12-10", 47), count("2026-12-09", 45)],
				[],
			]),
		).toEqual([count("2026-12-09", 45), count("2026-12-10", 47), count("2026-12-11", 48), count("2026-12-12", 50)]);
	});

	it("measures the change across a page boundary", () => {
		const counts = mergeCountPages([[count("2026-12-12", 50), count("2026-12-11", 48)], [count("2026-12-10", 47)]]);

		expect(buildGrowthDays(counts, 51, "2026-12-12")).toEqual([
			day("2026-12-10", 47, 1),
			day("2026-12-11", 48, 2),
			day("2026-12-12", 50, 1),
		]);
	});
});

describe("granularityFor", () => {
	it("goes by day up to 92 days, by week up to two years, then by month", () => {
		expect(granularityFor(92)).toBe("day");
		expect(granularityFor(93)).toBe("week");
		expect(granularityFor(731)).toBe("week");
		expect(granularityFor(732)).toBe("month");
	});
});

describe("bucketChanges", () => {
	it("keeps one bucket per day", () => {
		const days = [day("2026-12-01", 10, 1), day("2026-12-02", null, null), day("2026-12-03", 12, null)];

		expect(bucketChanges(days, "day")).toEqual([
			{ change: 1, end: "2026-12-01", start: "2026-12-01" },
			{ change: null, end: "2026-12-02", start: "2026-12-02" },
			{ change: null, end: "2026-12-03", start: "2026-12-03" },
		]);
	});

	it("starts weeks on Monday", () => {
		const monday = "2026-12-07";
		const days = [
			day("2026-12-04", 100, 1),
			day("2026-12-05", 102, 2),
			day("2026-12-06", 105, 3),
			day(monday, 101, -4),
			day("2026-12-08", null, null),
			day("2026-12-13", 111, 10),
			day("2026-12-14", 116, 5),
		];

		expect(bucketChanges(days, "week")).toEqual([
			{ change: 6, end: "2026-12-06", start: "2026-12-04" },
			{ change: 6, end: "2026-12-13", start: monday },
			{ change: 5, end: "2026-12-14", start: "2026-12-14" },
		]);
	});

	it("groups by calendar month", () => {
		const days = [
			day("2026-01-30", 10, 2),
			day("2026-01-31", 13, 3),
			day("2026-02-01", 12, -1),
			day("2026-02-02", 12, 0),
		];

		expect(bucketChanges(days, "month")).toEqual([
			{ change: 5, end: "2026-01-31", start: "2026-01-30" },
			{ change: -1, end: "2026-02-02", start: "2026-02-01" },
		]);
	});

	it("leaves a bucket without a known change empty instead of zero", () => {
		const days = [day("2026-02-01", null, null), day("2026-02-02", 5, null)];

		expect(bucketChanges(days, "month")).toEqual([{ change: null, end: "2026-02-02", start: "2026-02-01" }]);
	});
});

describe("memberCountPoints and summarize", () => {
	const today = "2026-03-05";
	const days = buildGrowthDays(
		[
			{ count: 100, date: "2026-03-01" },
			{ count: 104, date: "2026-03-02" },
			{ count: 110, date: "2026-03-03" },
			{ count: 107, date: "2026-03-04" },
			{ count: 109, date: today },
		],
		112,
		today,
	);

	it("ends the member chart on the current count when the range ends today", () => {
		const span = { from: "2026-03-04", to: today } as const;

		expect(memberCountPoints(filterDays(days, span), 112, today)).toEqual([
			day("2026-03-04", 107, 2),
			day(today, 109, 3),
			{ count: 112, date: "now" },
		]);
		expect(memberCountPoints(filterDays(days, { from: "2026-03-02", to: "2026-03-03" }), 112, today)).toEqual([
			day("2026-03-02", 104, 6),
			day("2026-03-03", 110, -3),
		]);
	});

	it("measures a past range from 00:00 UTC of its first day to 00:00 UTC of the day after it", () => {
		expect(summarize(days, { from: "2026-03-02", to: "2026-03-03" }, 112)).toEqual({
			averagePerDay: 1.5,
			baseline: { count: 104, date: "2026-03-02" },
			bestDay: { change: 6, date: "2026-03-02" },
			end: { count: 107, date: "2026-03-04" },
			kind: "measured",
			netChange: 3,
			percentChange: 300 / 104,
			worstDay: { change: -3, date: "2026-03-03" },
		});
	});

	it("ends a range that runs through today on the current count", () => {
		expect(summarize(days, { from: "2026-03-04", to: today }, 112)).toEqual({
			averagePerDay: 2.5,
			baseline: { count: 107, date: "2026-03-04" },
			bestDay: { change: 3, date: today },
			end: { count: 112, date: "now" },
			kind: "measured",
			netChange: 5,
			percentChange: 500 / 107,
			worstDay: { change: 2, date: "2026-03-04" },
		});
	});

	it("starts at the first known count when the range opens on a gap, and ends at the last one", () => {
		const gappy = buildGrowthDays(
			[
				{ count: 100, date: "2026-03-01" },
				{ count: 200, date: "2026-03-03" },
				{ count: 190, date: "2026-03-05" },
			],
			195,
			"2026-03-06",
		);

		expect(summarize(gappy, { from: "2026-03-02", to: "2026-03-05" }, 195)).toEqual({
			averagePerDay: -5,
			baseline: { count: 200, date: "2026-03-03" },
			bestDay: null,
			end: { count: 190, date: "2026-03-05" },
			kind: "measured",
			netChange: -10,
			percentChange: -5,
			worstDay: null,
		});
	});

	it("has no percent change from zero members", () => {
		const fromZero = buildGrowthDays([{ count: 0, date: "2026-03-01" }], 3, "2026-03-01");

		expect(summarize(fromZero, { from: "2026-03-01", to: "2026-03-01" }, 3)).toMatchObject({
			kind: "measured",
			percentChange: null,
		});
	});

	it("finds no counts in a range without a recorded day", () => {
		const sparse = buildGrowthDays([{ count: 5, date: "2026-03-01" }], 9, "2026-03-04");

		expect(summarize([], { from: "2026-03-01", to: "2026-03-04" }, 9)).toEqual({ kind: "no-counts" });
		expect(summarize(sparse, { from: "2026-03-02", to: "2026-03-03" }, 9)).toEqual({ kind: "no-counts" });
		expect(summarize(sparse, { from: "2026-03-02", to: "2026-03-04" }, 9)).toEqual({ kind: "no-counts" });
	});

	it("names a recorded day with no later count in or right after the range to measure against", () => {
		const beforeGap = buildGrowthDays(
			[
				{ count: 100, date: "2026-03-01" },
				{ count: 104, date: "2026-03-02" },
				{ count: 110, date: "2026-03-05" },
			],
			112,
			"2026-03-06",
		);
		const recorded = { count: 104, date: "2026-03-02" };

		expect(summarize(beforeGap, { from: "2026-03-02", to: "2026-03-02" }, 112)).toEqual({
			kind: "no-later-count",
			recorded,
		});
		expect(summarize(beforeGap, { from: "2026-03-02", to: "2026-03-03" }, 112)).toEqual({
			kind: "no-later-count",
			recorded,
		});
		expect(summarize(beforeGap, { from: "2026-03-01", to: "2026-03-01" }, 112)).toMatchObject({
			kind: "measured",
			netChange: 4,
		});
	});
});
