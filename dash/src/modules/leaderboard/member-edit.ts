import { integer, maxValue, minValue, number, object, pipe } from "valibot";
import type { GetLevelsResponse } from "@/modules/leaderboard/api-types.ts";
import { MAX_XP, maxLevelForXpCurve, xpForLevel } from "@/modules/xp-curve/xp-curve.ts";
import { coerceToInt } from "@/utils/schemas.ts";

type Member = Pick<GetLevelsResponse["levels"][number], "level" | "progress">;
type XpCurve = GetLevelsResponse["xpCurve"];

/** The most progress a level holds: a member with all of it is at the next level. */
export const MAX_PROGRESS = 99;

/** Where a member stands, as the dialog's inputs hold it. */
export interface MemberEditValues {
	/** The level, as typed. */
	level: string;
	/** How far into `level` the member is: a whole percentage of the XP between it and the next level. */
	progress: number;
}

export function memberEditValues(member: Member, curve: XpCurve): MemberEditValues {
	return {
		// The API puts a member with `MAX_XP` at its last level, whatever the curve reaches
		level: String(Math.min(member.level, maxLevelForXpCurve(curve))),
		progress: Math.min(Math.round(member.progress), MAX_PROGRESS),
	};
}

export function memberEditSchema(curve: XpCurve) {
	const maxLevel = maxLevelForXpCurve(curve);
	const levelRange = `Enter a whole number from 0 to ${maxLevel.toLocaleString("en")}`;

	return object({
		level: pipe(coerceToInt, minValue(0, levelRange), maxValue(maxLevel, levelRange)),
		progress: pipe(number(), integer(), minValue(0), maxValue(MAX_PROGRESS)),
	});
}

/** `MemberEditValues` that passed `memberEditSchema`. */
export interface MemberEdit {
	readonly level: number;
	readonly progress: number;
}

/** The XP of a member who is `progress` percent into `level`. */
export function xpForMemberEdit({ level, progress }: MemberEdit, curve: XpCurve): number {
	const start = xpForLevel(curve, level);
	// As the API counts it: a level the curve puts past `MAX_XP` takes `MAX_XP`
	const next = Math.min(xpForLevel(curve, level + 1), MAX_XP);

	// Rounded down, so the member never reaches the next level
	return start + Math.floor(((next - start) * progress) / 100);
}
