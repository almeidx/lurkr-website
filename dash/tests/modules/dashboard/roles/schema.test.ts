import { snowflakes } from "@tests/helpers/snowflakes.ts";
import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { type AutoRoleFlag, UserFlags } from "@/modules/dashboard/api-types.ts";
import { rolesSchema, type RolesValues } from "@/modules/dashboard/roles/schema.ts";

const MINUTE = 60_000;

const badgeRole: AutoRoleFlag = { flagId: UserFlags.ActiveDeveloper, id: "a1", roleIds: ["323456789012345678"] };

const values: RolesValues = {
	autoRole: ["123456789012345678", "223456789012345678"],
	autoRoleFlags: [badgeRole],
	autoRoleTimeout: 10,
	autoRoleWaitForRules: true,
	mentionCooldown: 30,
	mentionCooldownRoles: ["423456789012345678"],
};

function parse(overrides: Partial<RolesValues>, premium = false) {
	return safeParse(rolesSchema(premium), { ...values, ...overrides });
}

describe("roles schema", () => {
	it("parses the form's values, converting the intervals to milliseconds", () => {
		expect(parse({}).output).toEqual({
			autoRole: ["123456789012345678", "223456789012345678"],
			autoRoleFlags: [badgeRole],
			autoRoleTimeout: 10 * MINUTE,
			autoRoleWaitForRules: true,
			mentionCooldown: 30 * MINUTE,
			mentionCooldownRoles: ["423456789012345678"],
		});
	});

	it("parses everything turned off", () => {
		const result = parse({
			autoRole: [],
			autoRoleFlags: [],
			autoRoleTimeout: 0,
			autoRoleWaitForRules: false,
			mentionCooldown: 0,
			mentionCooldownRoles: [],
		});

		expect(result.output).toEqual({
			autoRole: [],
			autoRoleFlags: [],
			autoRoleTimeout: null,
			autoRoleWaitForRules: false,
			mentionCooldown: null,
			mentionCooldownRoles: [],
		});
	});

	it("accepts an on join delay of 1 to 30 minutes", () => {
		expect(parse({ autoRoleTimeout: 1 }).success).toBe(true);
		expect(parse({ autoRoleTimeout: 30 }).success).toBe(true);
		expect(parse({ autoRoleTimeout: 31 }).success).toBe(false);
	});

	it("limits a regular server to a 6 hour mention cooldown", () => {
		expect(parse({ mentionCooldown: 360 }).output).toHaveProperty("mentionCooldown", 360 * MINUTE);
		expect(parse({ mentionCooldown: 361 }).success).toBe(false);
	});

	it("limits a premium server to a 24 hour mention cooldown", () => {
		expect(parse({ mentionCooldown: 1440 }, true).output).toHaveProperty("mentionCooldown", 1440 * MINUTE);
		expect(parse({ mentionCooldown: 1441 }, true).success).toBe(false);
	});

	it("limits a regular server to 5 on join roles", () => {
		expect(parse({ autoRole: snowflakes(5) }).success).toBe(true);
		expect(parse({ autoRole: snowflakes(6) }).success).toBe(false);
	});

	it("limits a premium server to 25 on join roles", () => {
		expect(parse({ autoRole: snowflakes(25) }, true).success).toBe(true);
		expect(parse({ autoRole: snowflakes(26) }, true).success).toBe(false);
	});

	it("limits the mention cooldown to 25 roles", () => {
		expect(parse({ mentionCooldownRoles: snowflakes(25) }, true).success).toBe(true);
		expect(parse({ mentionCooldownRoles: snowflakes(26) }, true).success).toBe(false);
	});

	it("rejects a badge that does not exist", () => {
		expect(parse({ autoRoleFlags: [{ ...badgeRole, flagId: 3 as AutoRoleFlag["flagId"] }] }).success).toBe(false);
	});

	it("rejects a badge without roles, under them", () => {
		expect(
			parse({ autoRoleFlags: [{ ...badgeRole, roleIds: [] }] }).issues?.map((issue) =>
				issue.path?.map(({ key }) => key),
			),
		).toEqual([["autoRoleFlags", 0, "roleIds"]]);
	});

	it("limits a badge to 5 roles, reported under its row", () => {
		const withRoles = (count: number) => [{ ...badgeRole, roleIds: snowflakes(count) }];

		expect(parse({ autoRoleFlags: withRoles(5) }).success).toBe(true);
		expect(parse({ autoRoleFlags: withRoles(6) }).issues?.map((issue) => issue.path?.map(({ key }) => key))).toEqual([
			["autoRoleFlags", 0, "roleIds"],
		]);
	});

	it("limits the on join roles for badges to 5 entries", () => {
		const flags = Object.values(UserFlags);
		const entries = (count: number) =>
			Array.from({ length: count }, (_, index) => ({ ...badgeRole, flagId: flags[index]!, id: `id-${index}` }));

		expect(parse({ autoRoleFlags: entries(5) }).success).toBe(true);
		expect(parse({ autoRoleFlags: entries(6) }).success).toBe(false);
	});

	it("rejects a repeated badge, under the later entry's badge", () => {
		expect(
			parse({ autoRoleFlags: [badgeRole, { ...badgeRole, id: "a2" }] }).issues?.map((issue) =>
				issue.path?.map(({ key }) => key),
			),
		).toEqual([["autoRoleFlags", 1, "flagId"]]);
	});
});
