import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { vanitySchema } from "@/modules/leaderboard/vanity.ts";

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
