import { describe, expect, it } from "vitest";
import { XP_CURVE_PRESETS } from "@/lib/guild-config.ts";
import { describeXpCurve, levelForXp, maxLevelForXpCurve, xpCurveError, xpForLevel } from "@/lib/xp-curve.ts";

describe("xpForLevel", () => {
	it.each([
		["lurkr", 1, 100],
		["lurkr", 2, 150],
		["lurkr", 10, 4150],
		["lurkr", 100, 490_150],
		["amari", 1, 35],
		["amari", 10, 1655],
		["mee6", 1, 100],
		["mee6", 2, 255],
		["mee6", 10, 4675],
	] as const)("%s preset needs the published XP total at level %i", (preset, level, xp) => {
		expect(xpForLevel(XP_CURVE_PRESETS[preset], level)).toBe(xp);
	});

	it("needs no XP at or below level 0, whatever the constant term", () => {
		expect(xpForLevel([150, -100, 50], 0)).toBe(0);
		expect(xpForLevel([150, -100, 50], -3)).toBe(0);
	});

	it("rounds to the nearest whole XP", () => {
		expect(xpForLevel([0, 0.4], 1)).toBe(0);
		expect(xpForLevel([0, 0.6], 1)).toBe(1);
		expect(xpForLevel([0, 2.5], 3)).toBe(8);
	});

	it.each(Object.entries(XP_CURVE_PRESETS))("%s preset needs more XP for every next level", (_preset, curve) => {
		let previousXp = 0;

		for (let level = 1; level <= 1000; level++) {
			const xp = xpForLevel(curve, level);
			expect(xp, `level ${level}`).toBeGreaterThan(previousXp);
			previousXp = xp;
		}
	});
});

describe("xpCurveError", () => {
	it.each(Object.entries(XP_CURVE_PRESETS))("accepts the %s preset", (_preset, curve) => {
		expect(xpCurveError(curve)).toBeNull();
	});

	it("accepts the smallest and largest number of coefficients", () => {
		expect(xpCurveError([0, 100])).toBeNull();
		expect(xpCurveError([0, 1, 1, 1, 1])).toBeNull();
	});

	it.each([
		["none", []],
		["one", [100]],
		["six", [0, 1, 1, 1, 1, 1]],
	])("rejects a curve with %s coefficients", (_count, curve) => {
		expect(xpCurveError(curve)).toContain("Number of coefficients must be between 2 and 5");
	});

	it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
		"rejects a %d coefficient and says where it is",
		(coefficient) => {
			expect(xpCurveError([0, 100, coefficient])).toContain("index 2 is not a finite number");
		},
	);

	it("rejects a curve of only zeros", () => {
		expect(xpCurveError([0, 0, 0])).toContain("All coefficients cannot be zero");
	});

	it("rejects a curve that goes negative, naming the level and its XP", () => {
		const error = xpCurveError([-100, 50]);

		expect(error).toContain("XP cannot be negative");
		expect(error).toContain("level 1");
		expect(error).toContain("-50");
	});

	it("rejects a flat curve, naming the first level that needs no extra XP", () => {
		const error = xpCurveError([100, 0]);

		expect(error).toContain("XP must strictly increase");
		expect(error).toContain("Level 2 requires 100 XP");
		expect(error).toContain("level 1 (100 XP)");
	});

	it("rejects a curve whose first level rounds down to no XP", () => {
		expect(xpCurveError([0, 0.001])).toContain("XP must strictly increase");
	});

	it("rejects a curve that is past its peak, naming the first level that needs less XP", () => {
		expect(xpCurveError([0, 16, -1])).toBe(
			"XP must strictly increase with each level. Level 9 requires 63 XP, same as or less than level 8 (64 XP).",
		);
	});

	it("rejects a dip between levels that are far apart", () => {
		const curve = [0, 36, -10.5, 1];
		expect(xpForLevel(curve, 3)).toBe(41);
		expect(xpForLevel(curve, 4)).toBe(40);
		expect(xpForLevel(curve, 5)).toBeGreaterThan(xpForLevel(curve, 2));

		expect(xpCurveError(curve)).toContain("Level 4 requires 40 XP, same as or less than level 3 (41 XP)");
	});

	it("rejects a curve that only starts falling at high levels", () => {
		expect(xpCurveError([0, 1000, -1])).toContain("Level 501 requires");
	});

	it("checks every level up to the highest one a role reward can be set for", () => {
		expect(xpCurveError([0, 19_998, -1])).toContain("Level 10000 requires 99980000 XP");
		expect(xpCurveError([0, 20_000, -1])).toBeNull();
	});

	it("rejects a curve whose steps are too shallow to need more XP at every level", () => {
		expect(xpCurveError([0, 0.6])).toContain("Level 2 requires 1 XP, same as or less than level 1 (1 XP)");
	});
});

describe("maxLevelForXpCurve", () => {
	it("is the last level of the default curve that fits a 32-bit XP total", () => {
		expect(maxLevelForXpCurve(XP_CURVE_PRESETS.lurkr)).toBe(6554);
		expect(xpForLevel(XP_CURVE_PRESETS.lurkr, 6554)).toBeLessThanOrEqual(2_147_483_647);
		expect(xpForLevel(XP_CURVE_PRESETS.lurkr, 6555)).toBeGreaterThan(2_147_483_647);
	});

	it("stops at the highest level a curve is checked for", () => {
		expect(maxLevelForXpCurve(XP_CURVE_PRESETS.amari)).toBe(10_000);
		expect(maxLevelForXpCurve([0, 1])).toBe(10_000);
	});

	it("is the exact level a steep curve reaches the limit at", () => {
		expect(maxLevelForXpCurve([0, 2_147_483_647])).toBe(1);
		expect(maxLevelForXpCurve([0, 0, 0, 0, 1])).toBe(215);
	});

	it("is 0 for a curve whose first level is already past the limit", () => {
		expect(maxLevelForXpCurve([0, 3_000_000_000])).toBe(0);
	});
});

describe("levelForXp", () => {
	it.each([
		[0, 0],
		[99, 0],
		[100, 1],
		[149, 1],
		[150, 2],
		[4150, 10],
		[2_147_483_646, 6554],
	])("with %i XP on the default curve is level %i", (xp, level) => {
		expect(levelForXp(XP_CURVE_PRESETS.lurkr, xp)).toBe(level);
	});

	it("is the highest level there is with the most XP there is, as the API counts it", () => {
		expect(levelForXp(XP_CURVE_PRESETS.lurkr, 2_147_483_647)).toBe(10_000);
	});

	it("reaches the last level of a curve that stays under the most XP there is", () => {
		expect(levelForXp([0, 1], 9_999)).toBe(9_999);
		expect(levelForXp([0, 1], 10_000)).toBe(10_000);
		expect(levelForXp([0, 1], 50_000)).toBe(10_000);
	});
});

describe("describeXpCurve", () => {
	it("writes the terms from the highest power down", () => {
		expect(describeXpCurve([150, -100, 50])).toBe("50n² − 100n + 150");
		expect(describeXpCurve([1, 2, 3, 4, 5])).toBe("5n⁴ + 4n³ + 3n² + 2n + 1");
	});

	it("leaves out terms with a zero coefficient", () => {
		expect(describeXpCurve([0, 100])).toBe("100n");
		expect(describeXpCurve([7, 0, 0, 2])).toBe("2n³ + 7");
	});

	it("leaves out a coefficient of 1, except for the constant", () => {
		expect(describeXpCurve([1, 1, 1])).toBe("n² + n + 1");
		expect(describeXpCurve([0, -1, 1])).toBe("n² − n");
	});

	it("puts the sign of a negative leading term right in front of it", () => {
		expect(describeXpCurve([5, -2])).toBe("−2n + 5");
		expect(describeXpCurve([0, 0, -1])).toBe("−n²");
	});

	it("rounds coefficients to two decimals and marks the formula as approximate", () => {
		expect(describeXpCurve(XP_CURVE_PRESETS.mee6)).toBe("≈1.67n³ + 22.5n² + 75.83n");
	});

	it("does not mark a formula as approximate when nothing was rounded", () => {
		expect(describeXpCurve([0, 0.25, 1.5])).toBe("1.5n² + 0.25n");
	});

	it("leaves out terms that round to zero and marks the formula as approximate", () => {
		expect(describeXpCurve([100, 0.001])).toBe("≈100");
		expect(describeXpCurve([0.004, 50, -0.001])).toBe("≈50n");
		expect(describeXpCurve([-0.002, 2, 0.003])).toBe("≈2n");
	});

	it("reads ≈0 when every term rounds to zero", () => {
		expect(describeXpCurve([0, 0.001])).toBe("≈0");
		expect(describeXpCurve([0.004, -0.001, 0.0049])).toBe("≈0");
	});
});
