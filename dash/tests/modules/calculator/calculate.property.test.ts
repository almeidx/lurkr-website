import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { calculate, type CalculatorState, initialCalculatorState, type Pace } from "@/modules/calculator/calculate.ts";
import { maxLevelForXpCurve, XP_CURVE_PRESETS } from "@/modules/xp/xp-curve.ts";

const CURVE = XP_CURVE_PRESETS.lurkr;
const MAX_LEVEL = maxLevelForXpCurve(CURVE);

const anyPace = fc.constantFrom<Pace>("active", "casual", "custom", "regular");
const anyText = fc.oneof(fc.string(), fc.integer().map(String), fc.double().map(String));
const anyLevel = fc.integer({ max: MAX_LEVEL, min: 0 });

const anyTyped: fc.Arbitrary<CalculatorState> = fc.record({
	currentLevel: anyText,
	customPace: anyText,
	desiredLevel: anyText,
	multiplier: anyText,
	xpGainInterval: anyText,
	xpPerMessageMax: anyText,
	xpPerMessageMin: anyText,
});

const anySettings = fc
	.record({
		customPace: fc.integer({ max: 10_000, min: 1 }),
		multiplier: fc.integer({ max: 500, min: 1 }).map((hundredths) => hundredths / 100),
		xp: fc.tuple(fc.integer({ max: 1000, min: 1 }), fc.integer({ max: 1000, min: 1 })),
		xpGainInterval: fc.integer({ max: 86_400, min: 10 }),
	})
	.map(({ customPace, multiplier, xp, xpGainInterval }) => ({
		customPace: String(customPace),
		multiplier: String(multiplier),
		xpGainInterval: String(xpGainInterval),
		xpPerMessageMax: String(Math.max(...xp)),
		xpPerMessageMin: String(Math.min(...xp)),
	}));

function between(current: number, desired: number, settings: Partial<CalculatorState> = {}) {
	const state = {
		...initialCalculatorState,
		...settings,
		currentLevel: String(current),
		desiredLevel: String(desired),
	};
	return calculate(state, "custom", CURVE);
}

describe("the calculator", () => {
	it("has whole, positive numbers or no result for anything typed in it", async () => {
		await fc.assert(
			fc.property(anyTyped, anyPace, (state, pace) => {
				const { result } = calculate(state, pace, CURVE);

				for (const value of Object.values(result ?? {})) {
					expect(Number.isSafeInteger(value) && value > 0).toBe(true);
				}
			}),
		);
	});

	it("has a result for exactly the levels above the current one", async () => {
		await fc.assert(
			fc.property(anyLevel, anyLevel, anySettings, (current, desired, settings) => {
				expect(between(current, desired, settings).result !== null).toBe(desired > current);
			}),
		);
	});

	it("needs as much XP for two steps as for both at once", async () => {
		await fc.assert(
			fc.property(fc.uniqueArray(anyLevel, { maxLength: 3, minLength: 3 }), (levels) => {
				const [low, middle, high] = levels.toSorted((a, b) => a - b) as [number, number, number];
				const xp = (from: number, to: number) => between(from, to).result!.expRequired;

				expect(xp(low, middle) + xp(middle, high)).toBe(xp(low, high));
			}),
		);
	});

	it("counts the fewest messages that earn the XP on average, and the fewest days that hold them", async () => {
		await fc.assert(
			fc.property(fc.uniqueArray(anyLevel, { maxLength: 2, minLength: 2 }), anySettings, (levels, settings) => {
				const { pace, result } = between(Math.min(...levels), Math.max(...levels), settings);
				const { approxMessages, days, expRequired } = result!;
				const xpPerMessage =
					((Number(settings.xpPerMessageMin) + Number(settings.xpPerMessageMax)) / 2) * Number(settings.multiplier);
				const rounding = 1e-9 * expRequired;

				expect(approxMessages * xpPerMessage).toBeGreaterThanOrEqual(expRequired - rounding);
				expect((approxMessages - 1) * xpPerMessage).toBeLessThan(expRequired + rounding);
				expect(days * pace!.perDay).toBeGreaterThanOrEqual(approxMessages);
				expect((days - 1) * pace!.perDay).toBeLessThan(approxMessages);
			}),
		);
	});
});
