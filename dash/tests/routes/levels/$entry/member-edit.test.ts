import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { MAX_XP } from "@/lib/xp-curve.ts";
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
		return planMemberEdit(edit, { xp });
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
});
