import { getDotPath, safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import type { GuildSettings } from "../../../../src/modules/dashboard/api-types.ts";
import {
	levelingSchema,
	type LevelingValues,
	levelingValues,
	type RoleRewardValues,
} from "../../../../src/modules/dashboard/leveling/schema.ts";
import { XP_CURVE_PRESETS } from "../../../../src/modules/dashboard/limits.ts";
import { embedValues } from "../../../../src/modules/dashboard/messages/embed/embed-values.ts";
import { snowflakes } from "../../../helpers/snowflakes.ts";

const embed = {
	author: { icon_url: "https://example.com/icon.png", name: "Lurkr", url: "https://lurkr.gg" },
	color: 0xff7077,
	description: "{user} reached level {level}",
	fields: [{ inline: true, name: "Level", value: "{level}" }],
	footer: { text: "Keep chatting" },
	image: { url: "https://example.com/banner.png" },
	thumbnail: { url: "https://example.com/thumbnail.png" },
	title: "Level up!",
	url: "https://lurkr.gg/levels",
};

const roleReward: RoleRewardValues = { id: "a1", level: "5", roleIds: ["423456789012345678"], stack: true };

const values: LevelingValues = {
	accentColour: "#ff7077",
	autoResetLevelsBan: false,
	autoResetLevelsLeave: true,
	leaderboardVisibility: "Public",
	levels: true,
	noRoleRewardRoles: [],
	noTopXpRoles: [],
	noXpRoles: ["523456789012345678"],
	syncRoleRewardsOnJoin: false,
	topXpRole: "623456789012345678",
	vanity: "lurkr",
	xpAnnounceChannel: "123456789012345678",
	xpAnnounceChannelType: "Custom",
	xpAnnounceLevels: ["5", "10"],
	xpAnnounceMinimumLevel: "3",
	xpAnnounceMultipleOf: "5",
	xpAnnounceOnlyXpRoles: false,
	xpChannelMode: "Blacklist",
	xpChannels: ["223456789012345678", "323456789012345678"],
	xpCurve: [150, -100, 50],
	xpDisallowedPrefixes: ["!", "?"],
	xpFromCommands: false,
	xpGainInterval: 60_000,
	xpInThreads: true,
	xpMessage: "{user} has reached level **{level}**",
	xpMessageEmbed: embedValues(embed),
	xpPerMessageMax: "40",
	xpPerMessageMin: "15",
	xpRoleRewards: [roleReward],
};

const output = {
	accentColour: "#ff7077",
	autoResetLevels: "Leave",
	leaderboardVisibility: "Public",
	levels: true,
	noRoleRewardRoles: [],
	noTopXpRoles: [],
	noXpRoles: ["523456789012345678"],
	syncRoleRewardsOnJoin: false,
	topXpRole: "623456789012345678",
	vanity: "lurkr",
	xpAnnounceChannel: "123456789012345678",
	xpAnnounceChannelType: "Custom",
	xpAnnounceLevels: [5, 10],
	xpAnnounceMinimumLevel: 3,
	xpAnnounceMultipleOf: 5,
	xpAnnounceOnlyXpRoles: false,
	xpChannelMode: "Blacklist",
	xpChannels: ["223456789012345678", "323456789012345678"],
	xpCurve: [150, -100, 50],
	xpDisallowedPrefixes: ["!", "?"],
	xpFromCommands: false,
	xpGainInterval: 60_000,
	xpInThreads: true,
	xpMessage: "{user} has reached level **{level}**",
	xpMessageEmbed: embed,
	xpPerMessageMax: 40,
	xpPerMessageMin: 15,
	xpRoleRewards: [{ ...roleReward, level: 5 }],
} satisfies Partial<GuildSettings>;

function parse(overrides: Partial<Record<keyof LevelingValues, unknown>>, premium = false) {
	return safeParse(levelingSchema(premium), { ...values, ...overrides });
}

function issues(overrides: Partial<Record<keyof LevelingValues, unknown>>) {
	return parse(overrides).issues?.map((issue) => ({ message: issue.message, path: getDotPath(issue) }));
}

function withRoleReward(patch: Partial<Record<keyof RoleRewardValues, unknown>>, premium = false) {
	return parse({ xpRoleRewards: [{ ...roleReward, ...patch }] }, premium);
}

describe("leveling values", () => {
	const settings = { ...output, xpAnnounceMinimumLevel: 0 } as unknown as GuildSettings;

	it("are saved back as the settings they were read from", () => {
		expect(safeParse(levelingSchema(false), levelingValues(settings, false)).output).toEqual(settings);
	});

	it("show a minimum level of 0, the API's default, as empty", () => {
		expect(levelingValues(settings, false).xpAnnounceMinimumLevel).toBe("");
	});

	it("read a public leaderboard as members-only on an age-restricted server", () => {
		expect(levelingValues(settings, true).leaderboardVisibility).toBe("MembersOnly");
		expect(levelingValues({ ...settings, leaderboardVisibility: "ManagersOnly" }, true).leaderboardVisibility).toBe(
			"ManagersOnly",
		);
	});
});

describe("leveling schema", () => {
	it("parses the form's values", () => {
		expect(safeParse(levelingSchema(false), values).output).toEqual(output);
	});

	it("parses values with every optional setting cleared", () => {
		const result = parse({
			leaderboardVisibility: "ManagersOnly",
			levels: false,
			noXpRoles: [],
			topXpRole: null,
			vanity: "",
			xpAnnounceChannel: null,
			xpAnnounceChannelType: "None",
			xpAnnounceLevels: [],
			xpAnnounceMinimumLevel: "",
			xpAnnounceMultipleOf: "",
			xpChannelMode: "Whitelist",
			xpChannels: [],
			xpDisallowedPrefixes: [],
			xpMessage: "",
			xpMessageEmbed: embedValues(null),
			xpRoleRewards: [],
		});

		expect(result.output).toMatchObject({
			topXpRole: null,
			vanity: null,
			xpAnnounceChannel: null,
			xpAnnounceLevels: [],
			xpAnnounceMinimumLevel: 0,
			xpAnnounceMultipleOf: null,
			xpMessage: null,
			xpMessageEmbed: null,
			xpRoleRewards: [],
		});
	});

	describe("automatic level reset", () => {
		it.each([
			[false, false, "None"],
			[true, false, "Leave"],
			[false, true, "Ban"],
			[true, true, "BanAndLeave"],
		])("combines leave %j and ban %j into %s", (autoResetLevelsLeave, autoResetLevelsBan, autoResetLevels) => {
			const result = parse({ autoResetLevelsBan, autoResetLevelsLeave });

			expect(result.output).toMatchObject({ autoResetLevels });
			expect(result.output).not.toHaveProperty("autoResetLevelsBan");
			expect(result.output).not.toHaveProperty("autoResetLevelsLeave");
		});
	});

	describe("XP per message", () => {
		it("accepts the same minimum and maximum", () => {
			expect(parse({ xpPerMessageMax: "25", xpPerMessageMin: "25" }).success).toBe(true);
		});

		it("rejects a minimum above the maximum, reporting it on the minimum", () => {
			expect(issues({ xpPerMessageMax: "15", xpPerMessageMin: "16" })).toEqual([
				{
					message: "Minimum XP per message must be less than or equal to maximum XP per message",
					path: "xpPerMessageMin",
				},
			]);
		});

		it("reports a minimum above the maximum while another field is invalid", () => {
			expect(issues({ vanity: "a", xpPerMessageMax: "15", xpPerMessageMin: "16" })?.map(({ path }) => path)).toEqual([
				"vanity",
				"xpPerMessageMin",
			]);
		});

		it("accepts the range 1 to 1000", () => {
			expect(parse({ xpPerMessageMax: "1000", xpPerMessageMin: "1" }).success).toBe(true);
		});

		it("rejects values outside 1 to 1000", () => {
			expect(parse({ xpPerMessageMin: "0" }).success).toBe(false);
			expect(parse({ xpPerMessageMax: "1001" }).success).toBe(false);
		});

		it.each(["", "15.5", "40xp"])("rejects %j, which is not a whole number, under the field", (xpPerMessageMax) => {
			expect(issues({ xpPerMessageMax })?.map(({ path }) => path)).toEqual(["xpPerMessageMax"]);
		});
	});

	describe("XP gain cooldown", () => {
		it("accepts 10 seconds to 24 hours", () => {
			expect(parse({ xpGainInterval: 10_000 }).success).toBe(true);
			expect(parse({ xpGainInterval: 86_400_000 }).success).toBe(true);
		});

		it("rejects values outside 10 seconds to 24 hours", () => {
			expect(parse({ xpGainInterval: 9999 }).success).toBe(false);
			expect(parse({ xpGainInterval: 86_400_001 }).success).toBe(false);
		});
	});

	describe("XP curve", () => {
		it("accepts a curve with fractional coefficients", () => {
			const result = parse({ xpCurve: [...XP_CURVE_PRESETS.mee6] });

			expect(result.output).toHaveProperty("xpCurve", XP_CURVE_PRESETS.mee6);
		});

		it("rejects an unusable curve with the reason it cannot be used", () => {
			expect(issues({ xpCurve: [0, 0] })).toEqual([
				{
					message: "All coefficients cannot be zero. At least one non-zero coefficient is required.",
					path: "xpCurve",
				},
			]);
		});

		it.each([
			["with too few coefficients", [100]],
			["that decreases", [1000, -1]],
		])("rejects a curve %s", (_reason, xpCurve) => {
			expect(parse({ xpCurve }).success).toBe(false);
		});
	});

	describe("level up message", () => {
		it("requires a channel when announcing in a custom channel", () => {
			expect(issues({ xpAnnounceChannel: null, xpAnnounceChannelType: "Custom" })).toEqual([
				{ message: "Missing Level Up Message Announcement channel", path: "xpAnnounceChannel" },
			]);
		});

		it.each(["Direct", "None", "SameChannel"])("needs no channel when announcing with %s", (xpAnnounceChannelType) => {
			expect(parse({ xpAnnounceChannel: null, xpAnnounceChannelType }).success).toBe(true);
		});

		it("saves no channel when announcing elsewhere than a custom channel", () => {
			expect(parse({ xpAnnounceChannelType: "Direct" }).output).toHaveProperty("xpAnnounceChannel", null);
		});

		it("rejects an unknown announcement type", () => {
			expect(parse({ xpAnnounceChannelType: "Everywhere" }).success).toBe(false);
		});

		it("accepts a message of 10 to 1800 characters", () => {
			expect(parse({ xpMessage: "a".repeat(10) }).success).toBe(true);
			expect(parse({ xpMessage: "a".repeat(1800) }).success).toBe(true);
		});

		it("rejects a message outside 10 to 1800 characters, under the field", () => {
			expect(issues({ xpMessage: "a".repeat(9) })?.map(({ path }) => path)).toEqual(["xpMessage"]);
			expect(issues({ xpMessage: "a".repeat(1801) })?.map(({ path }) => path)).toEqual(["xpMessage"]);
		});
	});

	describe("level up message conditions", () => {
		it.each(["0", "101", "ten", "1.5"])("rejects the announce level %j under its entry", (level) => {
			expect(issues({ xpAnnounceLevels: ["5", level] })?.map(({ path }) => path)).toEqual(["xpAnnounceLevels.1"]);
		});

		it("limits the announce levels to 100 entries", () => {
			const levels = (count: number) => Array.from({ length: count }, (_, index) => String(index + 1));

			expect(parse({ xpAnnounceLevels: levels(100) }).success).toBe(true);
			expect(issues({ xpAnnounceLevels: [...levels(100), "1"] })?.map(({ path }) => path)).toEqual([
				"xpAnnounceLevels",
			]);
		});

		it("accepts a minimum level of 1 to 500", () => {
			expect(parse({ xpAnnounceMinimumLevel: "1" }).output).toHaveProperty("xpAnnounceMinimumLevel", 1);
			expect(parse({ xpAnnounceMinimumLevel: "500" }).output).toHaveProperty("xpAnnounceMinimumLevel", 500);
		});

		it("rejects a minimum level outside 1 to 500", () => {
			expect(parse({ xpAnnounceMinimumLevel: "0" }).success).toBe(false);
			expect(parse({ xpAnnounceMinimumLevel: "501" }).success).toBe(false);
		});

		it("accepts a factor of 1 to 250", () => {
			expect(parse({ xpAnnounceMultipleOf: "1" }).output).toHaveProperty("xpAnnounceMultipleOf", 1);
			expect(parse({ xpAnnounceMultipleOf: "250" }).output).toHaveProperty("xpAnnounceMultipleOf", 250);
		});

		it("rejects a factor outside 1 to 250", () => {
			expect(parse({ xpAnnounceMultipleOf: "0" }).success).toBe(false);
			expect(parse({ xpAnnounceMultipleOf: "251" }).success).toBe(false);
		});
	});

	describe("level up message embed", () => {
		it("rejects an embed that breaks a limit, reporting where in the embed", () => {
			expect(issues({ xpMessageEmbed: embedValues({ ...embed, title: "a".repeat(257) }) })).toEqual([
				{ message: expect.any(String), path: "xpMessageEmbed.title" },
			]);
		});

		it("makes the same values for the same embed, so a render doesn't reset the form", () => {
			expect(embedValues(embed)).toEqual(embedValues(embed));
		});

		it("gives each saved field a key of its own, however alike two of them are", () => {
			const [first, second] = embedValues({
				fields: [
					{ name: "A", value: "a" },
					{ name: "A", value: "a" },
				],
			}).fields;

			expect(first?.key).not.toBe(second?.key);
		});

		it("saves the fields without the keys they are edited under", () => {
			expect(parse({ xpMessageEmbed: embedValues(embed) }).output).toHaveProperty(
				"xpMessageEmbed.fields",
				embed.fields,
			);
		});

		it("keeps a black embed black", () => {
			expect(embedValues({ ...embed, color: 0 }).color).toBe("#000000");
			expect(parse({ xpMessageEmbed: embedValues({ ...embed, color: 0 }) }).output).toHaveProperty(
				"xpMessageEmbed.color",
				0,
			);
		});

		it("saves an empty embed as no embed", () => {
			expect(parse({ xpMessageEmbed: embedValues(null) }).output).toHaveProperty("xpMessageEmbed", null);
		});
	});

	describe("role rewards", () => {
		it("accepts levels 1 to 10000", () => {
			expect(withRoleReward({ level: "1" }).success).toBe(true);
			expect(withRoleReward({ level: "10000" }).success).toBe(true);
		});

		it.each(["0", "10001", "2.5", ""])("rejects a reward at level %j under its level", (level) => {
			expect(
				parse({ xpRoleRewards: [roleReward, { ...roleReward, id: "a2", level }] }).issues?.map((issue) =>
					getDotPath(issue),
				),
			).toEqual(["xpRoleRewards.1.level"]);
		});

		it("rejects a reward role that is not an ID", () => {
			expect(withRoleReward({ roleIds: ["everyone"] }).success).toBe(false);
		});

		it("limits a regular server to 3 roles per reward, under the reward's roles", () => {
			expect(withRoleReward({ roleIds: snowflakes(3) }).success).toBe(true);
			expect(withRoleReward({ roleIds: snowflakes(4) }).issues?.map((issue) => getDotPath(issue))).toEqual([
				"xpRoleRewards.0.roleIds",
			]);
		});

		it("rejects a reward without roles, under them", () => {
			expect(withRoleReward({ roleIds: [] }).issues?.map((issue) => getDotPath(issue))).toEqual([
				"xpRoleRewards.0.roleIds",
			]);
		});

		it("rejects a level that another reward is for, under the later one", () => {
			expect(
				parse({ xpRoleRewards: [roleReward, { ...roleReward, id: "a2", level: "05" }] }).issues?.map((issue) =>
					getDotPath(issue),
				),
			).toEqual(["xpRoleRewards.1.level"]);
		});

		it("saves the rewards in order of level", () => {
			const result = parse({ xpRoleRewards: [{ ...roleReward, id: "a2", level: "10" }, roleReward] });

			expect(result.output).toHaveProperty("xpRoleRewards", [
				{ ...roleReward, level: 5 },
				{ ...roleReward, id: "a2", level: 10 },
			]);
		});

		it("limits a premium server to 10 roles per reward", () => {
			expect(withRoleReward({ roleIds: snowflakes(10) }, true).success).toBe(true);
			expect(withRoleReward({ roleIds: snowflakes(11) }, true).success).toBe(false);
		});

		it.each([
			[false, 50],
			[true, 100],
		])("limits a server with premium %j to %i rewards", (premium, limit) => {
			const rewards = (count: number) =>
				Array.from({ length: count }, (_, index) => ({ ...roleReward, id: `id-${index}`, level: String(index + 1) }));

			expect(parse({ xpRoleRewards: rewards(limit) }, premium).success).toBe(true);
			expect(parse({ xpRoleRewards: rewards(limit + 1) }, premium).success).toBe(false);
		});
	});

	describe("channel and role lists", () => {
		it.each([
			["noRoleRewardRoles", false, 10],
			["noRoleRewardRoles", true, 25],
			["noTopXpRoles", false, 10],
			["noTopXpRoles", true, 25],
			["noXpRoles", false, 5],
			["noXpRoles", true, 10],
			["xpChannels", false, 30],
			["xpChannels", true, 50],
		])("limits %s on a server with premium %j to %i entries", (setting, premium, limit) => {
			expect(parse({ [setting]: snowflakes(limit) }, premium).success).toBe(true);
			expect(parse({ [setting]: snowflakes(limit + 1) }, premium).success).toBe(false);
		});
	});

	describe("disallowed prefixes", () => {
		const prefixes = (count: number) => Array.from({ length: count }, (_, index) => `!${index}`);

		it("accepts a prefix of up to 25 characters, reporting a longer one under its entry", () => {
			expect(parse({ xpDisallowedPrefixes: ["a".repeat(25)] }).success).toBe(true);
			expect(issues({ xpDisallowedPrefixes: ["!", "a".repeat(26)] })?.map(({ path }) => path)).toEqual([
				"xpDisallowedPrefixes.1",
			]);
		});

		it("limits a regular server to 10 prefixes", () => {
			expect(parse({ xpDisallowedPrefixes: prefixes(10) }).success).toBe(true);
			expect(parse({ xpDisallowedPrefixes: prefixes(11) }).success).toBe(false);
		});

		it("limits a premium server to 25 prefixes", () => {
			expect(parse({ xpDisallowedPrefixes: prefixes(25) }, true).success).toBe(true);
			expect(parse({ xpDisallowedPrefixes: prefixes(26) }, true).success).toBe(false);
		});
	});

	describe("customisation and leaderboard", () => {
		it("accepts a rank card colour in either case", () => {
			expect(parse({ accentColour: "#FFAA00" }).output).toHaveProperty("accentColour", "#FFAA00");
		});

		it.each(["ff7077", "#fff", "#ff70777", "red"])("rejects the rank card colour %j", (accentColour) => {
			expect(parse({ accentColour }).success).toBe(false);
		});

		it.each(["My Server", "a", "a".repeat(33)])("rejects the leaderboard vanity %j under the field", (vanity) => {
			expect(issues({ vanity })?.map(({ path }) => path)).toEqual(["vanity"]);
		});

		it("rejects an unknown leaderboard visibility", () => {
			expect(parse({ leaderboardVisibility: "Private" }).success).toBe(false);
		});

		it("rejects an unknown leveling channel mode", () => {
			expect(parse({ xpChannelMode: "Allowlist" }).success).toBe(false);
		});
	});
});
