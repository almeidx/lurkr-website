import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { importBotDataSchema, type ImportValues } from "../../../../src/modules/dashboard/import/schema.ts";

const values: ImportValues = {
	bot: "Mee6",
	minLevel: "5",
	withRoleRewards: true,
};

function parse(overrides: Partial<ImportValues>) {
	return safeParse(importBotDataSchema, { ...values, ...overrides });
}

describe("import schema", () => {
	it("parses the form's values", () => {
		expect(parse({}).output).toEqual({
			bot: "Mee6",
			minLevel: 5,
			withRoleRewards: true,
		});
	});

	it("parses the values with the role rewards switched off", () => {
		expect(parse({ bot: "Amari", minLevel: "3", withRoleRewards: false }).output).toEqual({
			bot: "Amari",
			minLevel: 3,
			withRoleRewards: false,
		});
	});

	it.each(["Amari", "Mee6", "Polaris"] as const)("accepts an import from %s", (bot) => {
		expect(parse({ bot }).output).toHaveProperty("bot", bot);
	});

	it.each(["Lurkr", "mee6", ""])("rejects an import from the unknown bot %j", (bot) => {
		expect(safeParse(importBotDataSchema, { ...values, bot }).success).toBe(false);
	});

	it("rejects the values while no bot is picked", () => {
		const result = parse({ bot: null });

		expect(result.success).toBe(false);
		expect(result.issues?.[0].message).toBe("Select your current bot");
	});

	it("accepts a minimum level of 3 to 20", () => {
		expect(parse({ minLevel: "3" }).output).toHaveProperty("minLevel", 3);
		expect(parse({ minLevel: "20" }).output).toHaveProperty("minLevel", 20);
	});

	it.each(["2", "21", "5.5", "", "five"])("rejects a minimum level of %j", (minLevel) => {
		expect(parse({ minLevel }).success).toBe(false);
	});
});
