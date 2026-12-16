import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { vanitySchema } from "@/modules/leaderboard/vanity.ts";
import { coerceToInt, minuteInterval, snowflake, snowflakeList } from "@/utils/schemas.ts";
import { snowflakes } from "../helpers/snowflakes.ts";

const MINUTE = 60_000;

describe("coerceToInt", () => {
	it.each([
		["42", 42],
		["0", 0],
		["-7", -7],
		["+7", 7],
		[" 10 ", 10],
	])("reads %j as %i", (value, expected) => {
		expect(safeParse(coerceToInt, value).output).toBe(expected);
	});

	it.each(["abc", "", "   ", "12abc", "1.5", "1e3", "0x10", "9007199254740993", 42, 1.5])("rejects %j", (value) => {
		expect(safeParse(coerceToInt, value).success).toBe(false);
	});

	it("says that a fraction is not a whole number", () => {
		expect(safeParse(coerceToInt, "1.5").issues?.map((issue) => issue.message)).toEqual(["Expected a whole number"]);
	});
});

describe("minuteInterval", () => {
	const interval = minuteInterval(1, 30);

	it("turns the setting off for 0", () => {
		const result = safeParse(interval, 0);

		expect(result.success).toBe(true);
		expect(result.output).toBeNull();
	});

	it("converts minutes to milliseconds", () => {
		expect(safeParse(interval, 5).output).toBe(5 * MINUTE);
	});

	it("accepts both bounds", () => {
		expect(safeParse(interval, 1).output).toBe(MINUTE);
		expect(safeParse(interval, 30).output).toBe(30 * MINUTE);
	});

	it("rejects a value above the maximum", () => {
		expect(safeParse(interval, 31).success).toBe(false);
	});

	it("rejects a value below the minimum that is not the off value", () => {
		expect(safeParse(minuteInterval(5, 30), 4).success).toBe(false);
		expect(safeParse(interval, -1).success).toBe(false);
	});

	it.each([1.5, Number.NaN, "5"])("rejects %j", (value) => {
		expect(safeParse(interval, value).success).toBe(false);
	});

	it("says what range a value is out of", () => {
		expect(safeParse(interval, 31).issues?.map((issue) => issue.message)).toEqual(["Expected at most 30 minutes"]);
	});
});

describe("snowflake", () => {
	it("accepts no selection", () => {
		const result = safeParse(snowflake, null);

		expect(result.success).toBe(true);
		expect(result.output).toBeNull();
	});

	it.each(["12345678901234567", "123456789012345678", "1234567890123456789"])("accepts the ID %s", (id) => {
		expect(safeParse(snowflake, id).output).toBe(id);
	});

	it.each([
		["too short", "1234567890123456"],
		["too long", "12345678901234567890"],
		["starting with a zero", "012345678901234567"],
		["with a letter", "12345678901234567a"],
		["with surrounding whitespace", " 123456789012345678"],
	])("rejects an ID %s", (_reason, id) => {
		expect(safeParse(snowflake, id).success).toBe(false);
	});
});

describe("snowflakeList", () => {
	const list = snowflakeList(3);

	it("accepts an empty selection", () => {
		expect(safeParse(list, []).output).toEqual([]);
	});

	it("keeps the IDs in their order", () => {
		expect(safeParse(list, ["223456789012345678", "123456789012345678"]).output).toEqual([
			"223456789012345678",
			"123456789012345678",
		]);
	});

	it("accepts as many IDs as the limit", () => {
		expect(safeParse(list, snowflakes(3)).success).toBe(true);
	});

	it("rejects more IDs than the limit", () => {
		expect(safeParse(list, snowflakes(4)).success).toBe(false);
	});

	it("rejects a list with an entry that is not an ID", () => {
		expect(safeParse(list, ["123456789012345678", "everyone"]).success).toBe(false);
	});
});

describe("vanitySchema", () => {
	it.each(["ab", "lurkr", "server123", "a".repeat(32)])("accepts %s", (vanity) => {
		expect(safeParse(vanitySchema, vanity).output).toBe(vanity);
	});

	it.each([
		["shorter than 2 characters", "a"],
		["longer than 32 characters", "a".repeat(33)],
		["with uppercase letters", "Lurkr"],
		["with a hyphen", "my-server"],
		["with a space", "my server"],
		["with a slash", "a/b"],
	])("rejects a vanity %s", (_reason, vanity) => {
		expect(safeParse(vanitySchema, vanity).success).toBe(false);
	});
});
