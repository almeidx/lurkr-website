import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { XP_CURVE_PRESETS } from "@/lib/guild-config.ts";
import { levelForXp, MAX_XP } from "@/lib/xp-curve.ts";
import {
	type MemberEdit,
	memberEditSchema,
	type MemberEditValues,
	planMemberEdit,
} from "@/routes/levels/$entry/-member-edit.ts";

describe("member edit schema", () => {
	function parse(values: MemberEditValues) {
		return safeParse(memberEditSchema, values);
	}

	it("parses the amount typed", () => {
		expect(parse({ amount: " 250 ", kind: "add-xp" }).output).toEqual({ amount: 250, kind: "add-xp" });
	});

	it.each(["", "abc", "1.5", "1e3"])("rejects %j as an amount, under the amount", (amount) => {
		const result = parse({ amount, kind: "set-xp" });

		expect(result.issues?.map((issue) => issue.path?.map((item) => item.key))).toEqual([["amount"]]);
	});

	it.each([
		["add-xp", "0", false],
		["add-xp", "1", true],
		["remove-xp", "0", false],
		["remove-xp", "1", true],
		["set-xp", "-1", false],
		["set-xp", "0", true],
		["add-xp", String(MAX_XP), true],
		["add-xp", String(MAX_XP + 1), false],
		["set-xp", String(MAX_XP), true],
		["set-xp", String(MAX_XP + 1), false],
		["add-level", "0", false],
		["add-level", "1", true],
		["remove-level", "0", false],
		["set-level", "0", true],
		["set-level", "10000", true],
		["set-level", "10001", false],
	] as const)("%s of %s is valid: %s", (kind, amount, valid) => {
		expect(parse({ amount, kind }).success).toBe(valid);
	});

	it("names the range under the amount", () => {
		const [issue] = parse({ amount: "0", kind: "remove-xp" }).issues!;

		expect(issue.message).toBe("Enter a whole number from 1 to 2,147,483,647");
		expect(issue.path?.map((item) => item.key)).toEqual(["amount"]);
	});
});

describe("planMemberEdit", () => {
	function plan(edit: MemberEdit, xp: number) {
		const curve = XP_CURVE_PRESETS.lurkr;
		return planMemberEdit(edit, { level: levelForXp(curve, xp), xp }, curve);
	}

	it("adds XP as an increment", () => {
		expect(plan({ amount: 250, kind: "add-xp" }, 1000)).toMatchObject({
			request: { increment: 250 },
			result: { clamped: false, xp: 1250 },
		});
	});

	it("removes XP as a decrement", () => {
		expect(plan({ amount: 250, kind: "remove-xp" }, 1000)).toMatchObject({
			request: { decrement: 250 },
			result: { clamped: false, xp: 750 },
		});
	});

	it("sets XP to the number itself", () => {
		expect(plan({ amount: 0, kind: "set-xp" }, 1000)).toMatchObject({
			request: 0,
			result: { clamped: false, xp: 0 },
		});
		expect(plan({ amount: MAX_XP, kind: "set-xp" }, 1000)).toMatchObject({
			request: MAX_XP,
			result: { clamped: false, xp: MAX_XP },
		});
	});

	it("stops at the most XP a member can have, still asking for the whole amount", () => {
		expect(plan({ amount: 500, kind: "add-xp" }, MAX_XP - 100)).toMatchObject({
			request: { increment: 500 },
			result: { clamped: true, xp: MAX_XP },
		});
		expect(plan({ amount: 100, kind: "add-xp" }, MAX_XP - 100).result.clamped).toBe(false);
	});

	it("stops at 0, still asking for the whole amount", () => {
		expect(plan({ amount: 1001, kind: "remove-xp" }, 1000)).toMatchObject({
			request: { decrement: 1001 },
			result: { clamped: true, xp: 0 },
		});
		expect(plan({ amount: 1000, kind: "remove-xp" }, 1000).result).toMatchObject({ clamped: false, xp: 0 });
	});

	it("shows the level an XP edit leaves the member at", () => {
		expect(plan({ amount: 250, kind: "add-xp" }, 1000).result.level).toBe(5);
		expect(plan({ amount: 350, kind: "add-xp" }, 1000).result.level).toBe(6);
		expect(plan({ amount: 1000, kind: "remove-xp" }, 1000).result.level).toBe(0);
	});

	it("adds levels by setting the first XP of the level reached, dropping the progress into the current one", () => {
		// 200 XP is level 2, which starts at 150
		expect(plan({ amount: 2, kind: "add-level" }, 200)).toEqual({
			request: 550,
			result: { clamped: false, level: 4, xp: 550 },
		});
	});

	it("removes levels down to the first XP of the level reached, and no lower than level 0", () => {
		expect(plan({ amount: 1, kind: "remove-level" }, 4200)).toEqual({
			request: 3300,
			result: { clamped: false, level: 9, xp: 3300 },
		});
		expect(plan({ amount: 5, kind: "remove-level" }, 200)).toEqual({
			request: 0,
			result: { clamped: false, level: 0, xp: 0 },
		});
	});

	it("sets a level as its first XP", () => {
		expect(plan({ amount: 10, kind: "set-level" }, 200)).toEqual({
			request: 4150,
			result: { clamped: false, level: 10, xp: 4150 },
		});
		expect(plan({ amount: 0, kind: "set-level" }, 200)).toEqual({
			request: 0,
			result: { clamped: false, level: 0, xp: 0 },
		});
	});

	it("sets a level past the most XP a member can have as that much XP", () => {
		expect(plan({ amount: 6554, kind: "set-level" }, 200).result).toMatchObject({ clamped: false, level: 6554 });
		expect(plan({ amount: 6555, kind: "set-level" }, 200)).toEqual({
			request: MAX_XP,
			result: { clamped: true, level: 10_000, xp: MAX_XP },
		});
		expect(plan({ amount: 1, kind: "add-level" }, MAX_XP - 1)).toEqual({
			request: MAX_XP,
			result: { clamped: true, level: 10_000, xp: MAX_XP },
		});
	});
});
