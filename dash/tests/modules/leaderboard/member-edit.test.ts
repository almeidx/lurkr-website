import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { XP_CURVE_PRESETS } from "../../../src/modules/dashboard/limits.ts";
import {
	memberEditSchema,
	type MemberEditValues,
	memberEditValues,
	xpForMemberEdit,
} from "../../../src/modules/leaderboard/member-edit.ts";

// 50n² − 100n + 150: level 16 starts at 11,350 XP and level 17 at 12,900. Its last level within `MAX_XP` is 6,554
const CURVE = XP_CURVE_PRESETS.lurkr;

describe("member edit values", () => {
	it("starts from the member's level and their progress in whole percent", () => {
		expect(memberEditValues({ level: 16, progress: 63.87 }, CURVE)).toEqual({ level: "16", progress: 64 });
	});

	it("never starts at all of a level, which would be the next one", () => {
		expect(memberEditValues({ level: 16, progress: 99.96 }, CURVE).progress).toBe(99);
	});

	it("starts a member with the most XP there is at the curve's last level", () => {
		expect(memberEditValues({ level: 10_000, progress: 100 }, CURVE)).toEqual({ level: "6554", progress: 99 });
	});
});

describe("member edit schema", () => {
	function parse(values: MemberEditValues) {
		return safeParse(memberEditSchema(CURVE), values);
	}

	it("parses the level typed", () => {
		expect(parse({ level: " 20 ", progress: 50 }).output).toEqual({ level: 20, progress: 50 });
	});

	it.each(["", "abc", "1.5", "1e3", "-1", "6555"])("rejects %j as a level, under the level", (level) => {
		const result = parse({ level, progress: 0 });

		expect(result.issues?.map((issue) => issue.path?.map((item) => item.key))).toEqual([["level"]]);
	});

	it.each(["0", "6554"])("accepts %j, an end of the curve, as a level", (level) => {
		expect(parse({ level, progress: 0 }).success).toBe(true);
	});

	it("takes the last level from the curve", () => {
		expect(safeParse(memberEditSchema([0, 1]), { level: "10000", progress: 0 }).success).toBe(true);
		expect(safeParse(memberEditSchema([0, 1]), { level: "10001", progress: 0 }).success).toBe(false);
	});
});

describe("xpForMemberEdit", () => {
	it.each([
		[0, 0, 0],
		[0, 50, 50],
		[0, 99, 99],
		[1, 0, 100],
		[16, 0, 11_350],
		[16, 64, 12_342],
		[16, 99, 12_884],
		[17, 0, 12_900],
	])("puts a member %i%% into level %i at %i XP", (level, progress, xp) => {
		expect(xpForMemberEdit({ level, progress }, CURVE)).toBe(xp);
	});

	it("keeps the member under the next level when a level is a few XP long", () => {
		// Level n starts at n XP: every level is 1 XP long
		expect(xpForMemberEdit({ level: 5, progress: 99 }, [0, 1])).toBe(5);
	});

	it("counts the curve's last level up to the most XP there is, without reaching it", () => {
		expect(xpForMemberEdit({ level: 6554, progress: 0 }, CURVE)).toBe(2_147_090_550);
		// 99% of the 393,097 XP left under 2,147,483,647
		expect(xpForMemberEdit({ level: 6554, progress: 99 }, CURVE)).toBe(2_147_479_716);
	});
});
