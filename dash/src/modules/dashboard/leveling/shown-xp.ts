import { xpForLevel } from "@/modules/xp-curve/xp-curve.ts";

/** The XP a level takes, as the curve's summary and chart show it. An invalid custom curve can go negative: that is 0. */
export function shownXp(curve: readonly number[], level: number) {
	return Math.max(0, xpForLevel(curve, level));
}
