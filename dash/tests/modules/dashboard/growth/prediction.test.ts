import { describe, expect, it } from "vitest";
import {
	forecast,
	parseTarget,
	predictTarget,
	projectedCount,
	upcomingTargets,
} from "../../../../src/modules/dashboard/growth/prediction.ts";

describe("forecast", () => {
	it("has no pace while tracking is off, even with an average from older counts", () => {
		expect(forecast({ averageDailyChange: 3.1, tracking: "DISABLED" })).toEqual({
			kind: "unavailable",
			reason: "not-tracked",
		});
		expect(forecast({ averageDailyChange: null, tracking: "NOT_ENOUGH_MEMBERS" })).toEqual({
			kind: "unavailable",
			reason: "not-tracked",
		});
	});

	it("has no pace without enough changes", () => {
		expect(forecast({ averageDailyChange: null, tracking: "OK" })).toEqual({
			kind: "unavailable",
			reason: "not-enough-data",
		});
	});

	it("keeps a pace that is zero or shrinking", () => {
		expect(forecast({ averageDailyChange: -4.1, tracking: "OK" })).toEqual({ averagePerDay: -4.1, kind: "pace" });
		expect(forecast({ averageDailyChange: 0, tracking: "OK" })).toEqual({ averagePerDay: 0, kind: "pace" });
	});
});

describe("predictTarget", () => {
	it("dates a target from today", () => {
		expect(predictTarget(6_000, 5_457, 10.153_846_153_846_153, "2026-12-11")).toEqual({
			date: "2027-02-02",
			days: 53,
			kind: "date",
		});
	});

	it("rounds the days down, as /predict does", () => {
		expect(predictTarget(110, 100, 4, "2026-12-11")).toEqual({ date: "2026-12-13", days: 2, kind: "date" });
		expect(predictTarget(103, 100, 4, "2026-12-11")).toEqual({ date: "2026-12-11", days: 0, kind: "date" });
	});

	it("dates a target up to the last day of the 20th year ahead", () => {
		expect(predictTarget(7_504, 0, 1, "2026-06-15")).toEqual({ date: "2046-12-31", days: 7_504, kind: "date" });
		expect(predictTarget(7_505, 0, 1, "2026-06-15")).toEqual({ kind: "too-far" });
	});

	it("is too far for a day past what a date can hold", () => {
		expect(predictTarget(100_000_000, 5_457, 0.001, "2026-12-11")).toEqual({ kind: "too-far" });
	});

	it("has reached a target at or below the current count, whatever the pace", () => {
		expect(predictTarget(5_457, 5_457, 10, "2026-12-11")).toEqual({ kind: "reached" });
		expect(predictTarget(2_000, 2_160, -4.1, "2026-12-11")).toEqual({ kind: "reached" });
	});

	it("has no date for a server that is not growing", () => {
		expect(predictTarget(2_500, 2_160, -4.1, "2026-12-11")).toEqual({ kind: "not-growing" });
		expect(predictTarget(2_500, 2_160, 0, "2026-12-11")).toEqual({ kind: "not-growing" });
	});
});

describe("upcomingTargets", () => {
	it("steps by the power of ten one digit below the leading one", () => {
		expect(upcomingTargets(5_457)).toEqual([5_500, 5_600, 5_700]);
		expect(upcomingTargets(123)).toEqual([130, 140, 150]);
		expect(upcomingTargets(1_234_567)).toEqual([1_300_000, 1_400_000, 1_500_000]);
		expect(upcomingTargets(9_990)).toEqual([10_000, 10_100, 10_200]);
	});

	it("starts above a count that is already round", () => {
		expect(upcomingTargets(5_000)).toEqual([5_100, 5_200, 5_300]);
		expect(upcomingTargets(100)).toEqual([110, 120, 130]);
	});

	it("steps by 10 under 100 members", () => {
		expect(upcomingTargets(37)).toEqual([40, 50, 60]);
		expect(upcomingTargets(99)).toEqual([100, 110, 120]);
		expect(upcomingTargets(7)).toEqual([10, 20, 30]);
		expect(upcomingTargets(0)).toEqual([10, 20, 30]);
	});
});

describe("projectedCount", () => {
	it("rounds the count at this pace", () => {
		expect(projectedCount(5_457, 10.153_846_153_846_153, 30)).toBe(5_762);
		expect(projectedCount(2_160, -4.142_857_142_857_143, 365)).toBe(648);
	});

	it("never goes below zero members", () => {
		expect(projectedCount(100, -4, 30)).toBe(0);
	});
});

describe("parseTarget", () => {
	it("reads a whole number of members", () => {
		expect(parseTarget("5500")).toBe(5_500);
		expect(parseTarget("0")).toBe(0);
	});

	it("reads anything else as no target", () => {
		expect(parseTarget("")).toBeNull();
		expect(parseTarget("12.5")).toBeNull();
		expect(parseTarget("-3")).toBeNull();
		expect(parseTarget("1e3")).toBeNull();
		expect(parseTarget("99999999999999999999")).toBeNull();
	});
});
