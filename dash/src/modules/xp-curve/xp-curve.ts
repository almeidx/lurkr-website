import {
	MAX_XP_CURVE_COEFFICIENTS,
	MAX_XP_ROLE_REWARD_LEVEL,
	MIN_XP_CURVE_COEFFICIENTS,
} from "@/modules/dashboard/limits.ts";

/**
 * An XP curve is a polynomial in the level `n`, with `curve[i]` the coefficient of `n^i`.
 */
type XpCurve = readonly number[];

/** The total XP required to reach `level`. */
export function xpForLevel(curve: XpCurve, level: number): number {
	if (level <= 0) {
		return 0;
	}

	return Math.round(curve.reduce((sum, coefficient, exponent) => sum + coefficient * level ** exponent, 0));
}

/** Why the curve can't be used, or `null` if it can. */
export function xpCurveError(curve: XpCurve): string | null {
	if (curve.length < MIN_XP_CURVE_COEFFICIENTS || curve.length > MAX_XP_CURVE_COEFFICIENTS) {
		return `Number of coefficients must be between ${MIN_XP_CURVE_COEFFICIENTS} and ${MAX_XP_CURVE_COEFFICIENTS}`;
	}

	const nonFiniteIndex = curve.findIndex((coefficient) => !Number.isFinite(coefficient));
	if (nonFiniteIndex !== -1) {
		return `Coefficient at index ${nonFiniteIndex} is not a finite number.`;
	}

	if (curve.every((coefficient) => coefficient === 0)) {
		return "All coefficients cannot be zero. At least one non-zero coefficient is required.";
	}

	// Every level a role reward can be set for, rounded as `xpForLevel` rounds, so no dip hides between sampled levels
	let previousXp = 0;

	for (let level = 1; level <= MAX_XP_ROLE_REWARD_LEVEL; level++) {
		const xp = xpForLevel(curve, level);

		if (xp < 0) {
			return `XP cannot be negative. At level ${level}, XP would be ${xp}.`;
		}

		if (xp <= previousXp) {
			return `XP must strictly increase with each level. Level ${level} requires ${xp} XP, same as or less than level ${level - 1} (${previousXp} XP).`;
		}

		previousXp = xp;
	}

	return null;
}

/** The most XP a member can have, which is also as far as the calculator counts: the largest signed 32-bit integer. */
export const MAX_XP = 2_147_483_647;

/**
 * The highest level whose XP total stays within `MAX_XP`, up to the highest level `xpCurveError` checks. The curve must
 * be valid, so XP rises with every level.
 */
export function maxLevelForXpCurve(curve: XpCurve): number {
	// `low` is within the limit; `high` is past it, or one above the last level, which is never looked at
	let low = 0;
	let high = MAX_XP_ROLE_REWARD_LEVEL + 1;

	while (high - low > 1) {
		const middle = Math.floor((low + high) / 2);

		if (xpForLevel(curve, middle) <= MAX_XP) {
			low = middle;
		} else {
			high = middle;
		}
	}

	return low;
}

const POWERS = ["", "n", "n²", "n³", "n⁴"];

/**
 * The curve as a formula, e.g. `50n² − 100n + 150`. Coefficients are rounded to two decimals, marked by `≈`; terms that
 * round to zero are left out, and a curve with no term left reads `≈0`.
 */
export function describeXpCurve(curve: XpCurve): string {
	let isRounded = false;
	let formula = "";

	for (let exponent = curve.length - 1; exponent >= 0; exponent--) {
		const coefficient = curve[exponent]!;
		const magnitude = Math.round(Math.abs(coefficient) * 100) / 100;
		isRounded ||= magnitude !== Math.abs(coefficient);
		if (magnitude === 0) continue;

		const sign = coefficient < 0 ? "−" : "+";
		formula += formula ? ` ${sign} ` : sign === "−" ? "−" : "";
		formula += `${magnitude === 1 && exponent > 0 ? "" : magnitude}${POWERS[exponent]}`;
	}

	return `${isRounded ? "≈" : ""}${formula || "0"}`;
}
