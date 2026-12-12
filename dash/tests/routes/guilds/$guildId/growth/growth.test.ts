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
	resolveRange,
	summarize,
} from "@/routes/guilds/$guildId/growth/-growth.ts";

function day(date: IsoDate, count: number | null, change: number | null): GrowthDay {
	return { change, count, date };
}

describe("buildGrowthDays", () => {
	it("puts each stored row on the day before it was stored, and today on the live count", () => {
		const counts = [
			{ count: 100, date: "2026-03-02" as const },
			{ count: 104, date: "2026-03-03" as const },
		];

		expect(buildGrowthDays(counts, 110, "2026-03-03")).toEqual([
			day("2026-03-01", 100, null),
			day("2026-03-02", 104, 4),
			day("2026-03-03", 110, 6),
		]);
	});

	it("keeps unrecorded days empty, and never measures a change across them", () => {
		const counts = [
			{ count: 100, date: "2026-03-02" as const },
			{ count: 90, date: "2026-03-05" as const },
		];

		expect(buildGrowthDays(counts, 95, "2026-03-05")).toEqual([
			day("2026-03-01", 100, null),
			day("2026-03-02", null, null),
			day("2026-03-03", null, null),
			day("2026-03-04", 90, null),
			day("2026-03-05", 95, 5),
		]);
	});

	it("runs through today when the last row is older", () => {
		const days = buildGrowthDays([{ count: 50, date: "2026-03-02" }], 52, "2026-03-04");

		expect(days.map(({ date }) => date)).toEqual(["2026-03-01", "2026-03-02", "2026-03-03", "2026-03-04"]);
		expect(days.at(-1)).toEqual(day("2026-03-04", 52, null));
	});

	it("has no days without a stored row", () => {
		expect(buildGrowthDays([], 1_000, "2026-03-04")).toEqual([]);
	});
});

describe("lastRecordedDay", () => {
	it("is the day the last stored row closed, however long ago", () => {
		const counts = [
			{ count: 100, date: "2026-03-02" as const },
			{ count: 104, date: "2026-03-03" as const },
		];

		expect(lastRecordedDay(buildGrowthDays(counts, 110, "2026-04-20"))).toBe("2026-03-02");
	});

	it("never is today, whose count is the live one", () => {
		const counts = [
			{ count: 100, date: "2026-03-02" as const },
			{ count: 104, date: "2026-03-03" as const },
		];

		expect(lastRecordedDay(buildGrowthDays(counts, 110, "2026-03-03"))).toBe("2026-03-02");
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
	for (let date = addDays(firstDay, 1); date <= lastDay; date = addDays(date, 1)) {
		counts.push({ count: 1_000 + counts.length, date });
	}
	const days = buildGrowthDays(counts, 2_000, lastDay);

	it("ends a preset today and counts today among its days", () => {
		const span = resolveRange({ kind: "preset", preset: "7d" }, days);
		const inRange = filterDays(days, span);

		expect(span).toEqual({ from: "2026-03-25", to: lastDay });
		expect(inRange).toHaveLength(7);
		expect(inRange[0]!.date).toBe("2026-03-25");
		expect(inRange.at(-1)!.date).toBe(lastDay);
	});

	it("starts a preset longer than the history at the first day", () => {
		expect(resolveRange({ kind: "preset", preset: "1y" }, days)).toEqual({ from: firstDay, to: lastDay });
		expect(resolveRange({ kind: "preset", preset: "all" }, days)).toEqual({ from: firstDay, to: lastDay });
	});

	it("keeps both edges of a custom range", () => {
		const inRange = filterDays(days, resolveRange({ from: "2026-02-10", kind: "custom", to: "2026-02-12" }, days));

		expect(inRange.map(({ date }) => date)).toEqual(["2026-02-10", "2026-02-11", "2026-02-12"]);
	});

	it("bounds a custom range to the days that exist", () => {
		expect(resolveRange({ from: "2025-06-01", kind: "custom", to: "2027-01-01" }, days)).toEqual({
			from: firstDay,
			to: lastDay,
		});
	});

	it("finds no days in a custom range outside the history", () => {
		const span = resolveRange({ from: "2025-06-01", kind: "custom", to: "2025-07-01" }, days);

		expect(filterDays(days, span)).toEqual([]);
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

describe("summarize", () => {
	it("measures the range from the count before its first change", () => {
		const summary = summarize([day("2026-03-02", 104, 4), day("2026-03-03", 110, 6), day("2026-03-04", 107, -3)]);

		expect(summary).toEqual({
			averagePerDay: 7 / 3,
			baseline: { count: 100, date: "2026-03-01" },
			bestDay: { change: 6, date: "2026-03-03" },
			end: { count: 107, date: "2026-03-04" },
			netChange: 7,
			percentChange: 7,
			worstDay: { change: -3, date: "2026-03-04" },
		});
	});

	it("starts at the first known count when the range opens on a gap", () => {
		const summary = summarize([
			day("2026-03-01", null, null),
			day("2026-03-02", 200, null),
			day("2026-03-04", 190, null),
		]);

		expect(summary).toMatchObject({
			averagePerDay: -5,
			baseline: { count: 200, date: "2026-03-02" },
			bestDay: null,
			netChange: -10,
			percentChange: -5,
			worstDay: null,
		});
	});

	it("has no percent change from zero members", () => {
		expect(summarize([day("2026-03-01", 0, null), day("2026-03-02", 3, 3)])?.percentChange).toBeNull();
	});

	it("has nothing to say about a range without two known counts", () => {
		expect(summarize([])).toBeNull();
		expect(summarize([day("2026-03-01", null, null), day("2026-03-02", null, null)])).toBeNull();
		expect(summarize([day("2026-03-02", 200, null)])).toBeNull();
	});
});
