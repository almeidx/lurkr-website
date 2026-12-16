import {
	MAX_XP_GAIN_INTERVAL,
	MAX_XP_PER_MESSAGE,
	MIN_XP_GAIN_INTERVAL,
	MIN_XP_PER_MESSAGE,
} from "@/modules/dashboard/leveling/limits.ts";
import { MAX_XP_MULTIPLIER_VALUE, MIN_XP_MULTIPLIER_VALUE } from "@/modules/dashboard/multipliers/limits.ts";
import { xpForLevel } from "@/modules/xp-curve/xp-curve.ts";
import { formatNumber } from "@/utils/format-number.ts";

const SECONDS_PER_DAY = 24 * 60 * 60;

/** Messages a day that earn XP, for each kind of chatter. */
export const PACE_PRESETS = { active: 200, casual: 10, regular: 50 } as const;

export type Pace = keyof typeof PACE_PRESETS | "custom";

/** The calculator's text boxes, as typed. */
export const initialCalculatorState = {
	currentLevel: "0",
	customPace: "50",
	desiredLevel: "",
	multiplier: "1",
	xpGainInterval: "60",
	xpPerMessageMax: "40",
	xpPerMessageMin: "15",
};

export type CalculatorState = typeof initialCalculatorState;

export interface CalculatorSettings {
	multiplier: number;
	/** Seconds. */
	xpGainInterval: number;
	xpPerMessageMax: number;
	xpPerMessageMin: number;
}

/** The server settings as numbers. A box that is empty or isn't a number counts as the default. */
export function parseSettings(state: CalculatorState): CalculatorSettings {
	return {
		multiplier: Number.parseFloat(state.multiplier) || 1,
		xpGainInterval: Number.parseInt(state.xpGainInterval, 10) || 60,
		xpPerMessageMax: Number.parseInt(state.xpPerMessageMax, 10) || 40,
		xpPerMessageMin: Number.parseInt(state.xpPerMessageMin, 10) || 15,
	};
}

export interface PaceInfo {
	/** Whether the pace asked for is more than the cooldown leaves room for. */
	isCapped: boolean;
	/** The most messages a day the cooldown lets earn XP. */
	max: number;
	/** Messages a day that earn XP, at most `max`. */
	perDay: number;
}

/**
 * How many messages a day earn XP at `pace`, or `null` for a custom pace that isn't a number of messages.
 *
 * @param xpGainInterval - The cooldown, in seconds.
 */
export function parsePace(pace: Pace, customPace: string, xpGainInterval: number): PaceInfo | null {
	const typed = pace === "custom" ? Number.parseInt(customPace, 10) : PACE_PRESETS[pace];

	if (Number.isNaN(typed) || typed < 1) {
		return null;
	}

	const max = Math.floor(SECONDS_PER_DAY / xpGainInterval);

	return { isCapped: typed > max, max, perDay: Math.min(typed, max) };
}

/**
 * What it takes to get from the current level to the desired one, or `null` while an input is missing or out of range.
 *
 * @param messagesPerDay - `parsePace`'s `perDay`, or `null` without a pace.
 * @param maxLevel - The highest level `xpCurve` can be calculated for, or `null` for a curve that can't be used.
 */
export function calculate(
	state: CalculatorState,
	{ multiplier, xpGainInterval, xpPerMessageMax, xpPerMessageMin }: CalculatorSettings,
	messagesPerDay: number | null,
	xpCurve: readonly number[],
	maxLevel: number | null,
) {
	if (maxLevel === null || messagesPerDay === null) {
		return null;
	}

	const desiredLevel = Number.parseInt(state.desiredLevel, 10);
	const currentLevel = Number.parseInt(state.currentLevel, 10) || 0;

	function isBetween(value: number, min: number, max: number) {
		return value >= min && value <= max;
	}

	if (
		Number.isNaN(desiredLevel) ||
		!isBetween(desiredLevel, 1, maxLevel) ||
		!isBetween(currentLevel, 0, maxLevel) ||
		desiredLevel <= currentLevel ||
		!isBetween(multiplier, MIN_XP_MULTIPLIER_VALUE, MAX_XP_MULTIPLIER_VALUE) ||
		!isBetween(xpGainInterval, MIN_XP_GAIN_INTERVAL / 1000, MAX_XP_GAIN_INTERVAL / 1000) ||
		!isBetween(xpPerMessageMin, MIN_XP_PER_MESSAGE, MAX_XP_PER_MESSAGE) ||
		!isBetween(xpPerMessageMax, MIN_XP_PER_MESSAGE, MAX_XP_PER_MESSAGE) ||
		xpPerMessageMin > xpPerMessageMax
	) {
		return null;
	}

	const expRequired = xpForLevel(xpCurve, desiredLevel) - xpForLevel(xpCurve, currentLevel);
	const avgXpPerMessage = (xpPerMessageMin + xpPerMessageMax) / 2;
	const approxMessages = Math.ceil(expRequired / avgXpPerMessage / multiplier);

	return {
		approxMessages,
		days: Math.ceil(approxMessages / messagesPerDay),
		desiredLevel,
		expRequired,
		/** Seconds of sending a message the moment each cooldown ends. */
		fastestTime: approxMessages * xpGainInterval,
	};
}

/** A number of days in the unit someone would say it in, e.g. "3 days", "3 weeks", "3 months", "4.9 years". */
export function prettyDays(days: number): string {
	if (days <= 1) {
		return "1 day";
	}

	if (days < 14) {
		return `${days} days`;
	}

	if (days < 8 * 7) {
		return `${Math.round(days / 7)} weeks`;
	}

	if (days < 2 * 365) {
		return `${Math.round(days / 30.44)} months`;
	}

	return `${formatNumber(days / 365.25)} years`;
}
