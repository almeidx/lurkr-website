import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { importBotDataSchema } from "@/routes/guilds/$guildId/import/-schema.ts";

const form = {
	bot: "Mee6",
	minLevel: "5",
	withRoleRewards: "on",
};

function parse(overrides: Record<string, string>) {
	return safeParse(importBotDataSchema, { ...form, ...overrides });
}

describe("import schema", () => {
	it("parses a submitted form", () => {
		expect(safeParse(importBotDataSchema, form).output).toEqual({
			bot: "Mee6",
			minLevel: 5,
			withRoleRewards: true,
		});
	});

	it("parses a form with the role rewards left unchecked", () => {
		expect(safeParse(importBotDataSchema, { bot: "Amari", minLevel: "3" }).output).toEqual({
			bot: "Amari",
			minLevel: 3,
			withRoleRewards: false,
		});
	});

	it.each(["Amari", "Mee6", "Polaris"])("accepts an import from %s", (bot) => {
		expect(parse({ bot }).output).toHaveProperty("bot", bot);
	});

	it.each(["Lurkr", "mee6", ""])("rejects an import from the unknown bot %j", (bot) => {
		expect(parse({ bot }).success).toBe(false);
	});

	it("rejects a form without a bot", () => {
		expect(safeParse(importBotDataSchema, { minLevel: "5" }).success).toBe(false);
	});

	it("accepts a minimum level of 3 to 20", () => {
		expect(parse({ minLevel: "3" }).output).toHaveProperty("minLevel", 3);
		expect(parse({ minLevel: "20" }).output).toHaveProperty("minLevel", 20);
	});

	it.each(["2", "21", "5.5", "", "five"])("rejects a minimum level of %j", (minLevel) => {
		expect(parse({ minLevel }).success).toBe(false);
	});
});
