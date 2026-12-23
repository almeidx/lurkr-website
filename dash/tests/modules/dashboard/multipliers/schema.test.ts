import { snowflakes } from "@tests/helpers/snowflakes.ts";
import { getDotPath, safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import type { GuildSettings, XpMultiplier } from "@/modules/dashboard/api-types.ts";
import {
	multipliersSchema,
	type MultipliersValues,
	multipliersValues,
	type MultiplierValues,
} from "@/modules/dashboard/multipliers/schema.ts";

const roleMultiplier: MultiplierValues = { id: "a1", multiplier: "1.5", targets: ["123456789012345678"], type: "Role" };
const channelMultiplier: MultiplierValues = {
	id: "b2",
	multiplier: "0.5",
	targets: ["223456789012345678"],
	type: "Channel",
};

const values: MultipliersValues = {
	prioritiseMultiplierRoleHierarchy: true,
	voteBoostedXp: true,
	xpGlobalMultiplier: 1.25,
	xpMultiplierMode: "Additive",
	xpMultipliers: [channelMultiplier, roleMultiplier],
};

const output = {
	...values,
	xpMultipliers: [
		{ ...channelMultiplier, multiplier: 0.5 },
		{ ...roleMultiplier, multiplier: 1.5 },
	],
} satisfies Partial<GuildSettings>;

function parse(overrides: Partial<MultipliersValues>, premium = false) {
	return safeParse(multipliersSchema(premium), { ...values, ...overrides });
}

function issues(xpMultipliers: MultiplierValues[]) {
	return parse({ xpMultipliers }).issues?.map((issue) => getDotPath(issue));
}

function multipliers(count: number) {
	return Array.from({ length: count }, (_, index) => ({
		...roleMultiplier,
		id: `id-${index}`,
		multiplier: String((index + 1) / 10),
	}));
}

function withTargets(count: number) {
	return [{ ...roleMultiplier, targets: snowflakes(count) }];
}

describe("multipliers schema", () => {
	it("parses the form's values", () => {
		expect(parse({}).output).toEqual(output);
	});

	it("saves the values the settings were read as", () => {
		const settings = output as unknown as GuildSettings;

		expect(safeParse(multipliersSchema(false), multipliersValues(settings)).output).toEqual(output);
	});

	it("parses no multipliers and the toggles off", () => {
		const result = parse({ prioritiseMultiplierRoleHierarchy: false, voteBoostedXp: false, xpMultipliers: [] });

		expect(result.output).toEqual({
			prioritiseMultiplierRoleHierarchy: false,
			voteBoostedXp: false,
			xpGlobalMultiplier: 1.25,
			xpMultiplierMode: "Additive",
			xpMultipliers: [],
		});
	});

	it("accepts every value the global multiplier slider can pick", () => {
		for (let step = 1; step <= 500; step++) {
			const xpGlobalMultiplier = Number((step * 0.01).toFixed(2));
			expect(parse({ xpGlobalMultiplier }).output, String(xpGlobalMultiplier)).toHaveProperty(
				"xpGlobalMultiplier",
				xpGlobalMultiplier,
			);
		}
	});

	it.each([0, 0.009, 5.01, -1, Number.NaN, Number.POSITIVE_INFINITY])(
		"rejects a global multiplier of %d",
		(xpGlobalMultiplier) => {
			expect(parse({ xpGlobalMultiplier }).success).toBe(false);
		},
	);

	it("rejects an unknown multiplier mode", () => {
		expect(parse({ xpMultiplierMode: "Lowest" as MultipliersValues["xpMultiplierMode"] }).success).toBe(false);
	});

	it.each([
		["0.01", 0.01],
		["5", 5],
		[" 2.50 ", 2.5],
		[".5", 0.5],
	])("reads a target multiplier typed as %j", (multiplier, value) => {
		expect(parse({ xpMultipliers: [{ ...roleMultiplier, multiplier }] }).output).toHaveProperty("xpMultipliers", [
			{ ...roleMultiplier, multiplier: value },
		]);
	});

	it.each(["", "0", "0.009", "5.01", "-1", "1e1", "1,5", "abc"])(
		"rejects a target multiplier typed as %j under its row",
		(multiplier) => {
			expect(issues([channelMultiplier, { ...roleMultiplier, multiplier }])).toEqual(["xpMultipliers.1.multiplier"]);
		},
	);

	it("rejects a value that another multiplier of its kind has, under the later one", () => {
		expect(issues([roleMultiplier, channelMultiplier, { ...roleMultiplier, id: "c3", multiplier: "1.50" }])).toEqual([
			"xpMultipliers.2.multiplier",
		]);
	});

	it("accepts a role and a channel multiplier of one value", () => {
		expect(parse({ xpMultipliers: [roleMultiplier, { ...channelMultiplier, multiplier: "1.5" }] }).success).toBe(true);
	});

	it("saves the multipliers in order of value", () => {
		const result = parse({ xpMultipliers: [{ ...roleMultiplier, multiplier: "3" }, channelMultiplier] });

		expect(result.output).toHaveProperty("xpMultipliers", [
			{ ...channelMultiplier, multiplier: 0.5 },
			{ ...roleMultiplier, multiplier: 3 },
		]);
	});

	it("rejects a multiplier for something other than a role or channel", () => {
		expect(parse({ xpMultipliers: [{ ...roleMultiplier, type: "User" as XpMultiplier["type"] }] }).success).toBe(false);
	});

	it("rejects a multiplier whose target is not an ID", () => {
		expect(parse({ xpMultipliers: [{ ...roleMultiplier, targets: ["everyone"] }] }).success).toBe(false);
	});

	it("rejects a multiplier without targets, under them", () => {
		expect(issues([{ ...roleMultiplier, targets: [] }])).toEqual(["xpMultipliers.0.targets"]);
	});

	it("limits a regular server to 5 multipliers", () => {
		expect(parse({ xpMultipliers: multipliers(5) }).success).toBe(true);
		expect(parse({ xpMultipliers: multipliers(6) }).success).toBe(false);
	});

	it("limits a premium server to 25 multipliers", () => {
		expect(parse({ xpMultipliers: multipliers(25) }, true).success).toBe(true);
		expect(parse({ xpMultipliers: multipliers(26) }, true).success).toBe(false);
	});

	it("limits a regular server to 30 targets per multiplier, reported under its row", () => {
		expect(parse({ xpMultipliers: withTargets(30) }).success).toBe(true);
		expect(issues(withTargets(31))).toEqual(["xpMultipliers.0.targets"]);
	});

	it("limits a premium server to 50 targets per multiplier", () => {
		expect(parse({ xpMultipliers: withTargets(50) }, true).success).toBe(true);
		expect(parse({ xpMultipliers: withTargets(51) }, true).success).toBe(false);
	});
});
