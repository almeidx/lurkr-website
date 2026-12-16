import { describe, expect, it } from "vitest";
import {
	calculate,
	initialCalculatorState,
	parsePace,
	parseSettings,
	prettyDays,
} from "../../../src/modules/calculator/calculate.ts";
import { XP_CURVE_PRESETS } from "../../../src/modules/dashboard/limits.ts";

describe("parsePace", () => {
	it("takes a preset's messages a day", () => {
		expect(parsePace("regular", "", 60)).toEqual({ isCapped: false, max: 1440, perDay: 50 });
	});

	it("caps a pace to the messages a day the cooldown leaves room for", () => {
		expect(parsePace("regular", "", 3600)).toEqual({ isCapped: true, max: 24, perDay: 24 });
		expect(parsePace("custom", "5000", 60)).toEqual({ isCapped: true, max: 1440, perDay: 1440 });
		expect(parsePace("custom", "1440", 60)).toEqual({ isCapped: false, max: 1440, perDay: 1440 });
	});

	it.each(["", "abc", "0", "-3"])("has no pace for a custom %j", (typed) => {
		expect(parsePace("custom", typed, 60)).toBeNull();
	});
});

describe("calculate", () => {
	function run(overrides: Partial<typeof initialCalculatorState>, messagesPerDay: number | null = 50) {
		const state = { ...initialCalculatorState, ...overrides };
		return calculate(state, parseSettings(state), messagesPerDay, XP_CURVE_PRESETS.lurkr, 6554);
	}

	it("counts the days at the pace and the time of nonstop chatting", () => {
		expect(run({ desiredLevel: "50" })).toEqual({
			approxMessages: 4370,
			days: 88,
			desiredLevel: 50,
			expRequired: 120_150,
			fastestTime: 4370 * 60,
		});
	});

	it("needs fewer messages with a multiplier, and only the XP between the two levels", () => {
		expect(run({ currentLevel: "10", desiredLevel: "50", multiplier: "2" })).toMatchObject({
			approxMessages: 2110,
			expRequired: 116_000,
		});
	});

	it("rounds a part of a day up to a whole one", () => {
		expect(run({ desiredLevel: "1" })?.days).toBe(1);
	});

	it.each([
		["no desired level", {}],
		["a desired level at or below the current one", { currentLevel: "5", desiredLevel: "5" }],
		["a level past the curve's highest", { desiredLevel: "6555" }],
		["a minimum XP above the maximum", { desiredLevel: "5", xpPerMessageMax: "10", xpPerMessageMin: "20" }],
		["a cooldown shorter than a server can set", { desiredLevel: "5", xpGainInterval: "5" }],
	])("has no result with %s", (_case, overrides) => {
		expect(run(overrides)).toBeNull();
	});

	it("has no result without a pace or a usable curve", () => {
		expect(run({ desiredLevel: "5" }, null)).toBeNull();
		expect(
			calculate(
				{ ...initialCalculatorState, desiredLevel: "5" },
				parseSettings(initialCalculatorState),
				50,
				[0, -5],
				null,
			),
		).toBeNull();
	});
});

describe("prettyDays", () => {
	it.each([
		[1, "1 day"],
		[2, "2 days"],
		[13, "13 days"],
		[14, "2 weeks"],
		[55, "8 weeks"],
		[56, "2 months"],
		[88, "3 months"],
		[729, "24 months"],
		[730, "2 years"],
		[1790, "4.9 years"],
	])("says %i days as %s", (days, said) => {
		expect(prettyDays(days)).toBe(said);
	});
});
