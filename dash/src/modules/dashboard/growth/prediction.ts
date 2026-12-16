import { addDays, type IsoDate } from "@/modules/dashboard/growth/growth.ts";
import type { GuildMemberCountsPage } from "@/modules/dashboard/growth/member-counts.ts";
import { Time } from "@/utils/time.ts";

export type Forecast =
	| { kind: "pace"; averagePerDay: number }
	| { kind: "unavailable"; reason: "not-enough-data" | "not-tracked" };

export type TargetPrediction =
	| { kind: "date"; date: IsoDate; days: number }
	| { kind: "not-growing" }
	| { kind: "reached" }
	| { kind: "too-far" };

export const MAX_YEARS_AHEAD = 20;

export function forecast({
	averageDailyChange,
	tracking,
}: Pick<GuildMemberCountsPage, "averageDailyChange" | "tracking">): Forecast {
	if (tracking !== "OK") return { kind: "unavailable", reason: "not-tracked" };
	if (averageDailyChange === null) return { kind: "unavailable", reason: "not-enough-data" };
	return { averagePerDay: averageDailyChange, kind: "pace" };
}

/** When the server reaches `target` members at this pace, worked out the way `/predict` does. */
export function predictTarget(
	target: number,
	memberCount: number,
	averagePerDay: number,
	today: IsoDate,
): TargetPrediction {
	if (target <= memberCount) return { kind: "reached" };
	if (averagePerDay <= 0) return { kind: "not-growing" };

	const days = Math.floor((target - memberCount) / averagePerDay);

	// Compared before the date exists, since a far enough day is past what a `Date` can hold
	const firstTooFarDay = Date.UTC(new Date(today).getUTCFullYear() + MAX_YEARS_AHEAD + 1, 0, 1);
	if (Date.parse(today) + days * Time.Days >= firstTooFarDay) return { kind: "too-far" };

	return { date: addDays(today, days), days, kind: "date" };
}

/** The next three multiples of the power of ten one digit below the count's leading one, and of at least 10. */
export function upcomingTargets(memberCount: number): [number, number, number] {
	const step = Math.max(10, 10 ** (String(memberCount).length - 2));
	const next = (Math.floor(memberCount / step) + 1) * step;

	return [next, next + step, next + 2 * step];
}

export function projectedCount(memberCount: number, averagePerDay: number, days: number) {
	return Math.max(0, Math.round(memberCount + averagePerDay * days));
}

/** A typed target member count, or `null` when it is not a whole number. */
export function parseTarget(input: string) {
	if (!/^\d+$/.test(input)) return null;

	const target = Number(input);
	return Number.isSafeInteger(target) ? target : null;
}
