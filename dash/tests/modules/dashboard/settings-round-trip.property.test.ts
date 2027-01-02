import { anySnowflake, anySnowflakes } from "@tests/helpers/arbitraries.ts";
import * as fc from "fast-check";
import { parse } from "valibot";
import { describe, expect, it } from "vitest";
import {
	AutoResetLevels,
	type Embed,
	type GuildSettings,
	LeaderboardVisibility,
	UserFlags,
	XpAnnouncementChannelType,
	XpChannelMode,
	XpMultiplierType,
} from "@/modules/dashboard/api-types.ts";
import { levelingSchema, levelingValues } from "@/modules/dashboard/leveling/schema.ts";
import { milestonesSchema, milestonesValues } from "@/modules/dashboard/milestones/schema.ts";
import { multipliersSchema, multipliersValues } from "@/modules/dashboard/multipliers/schema.ts";
import { rolesSchema, rolesValues } from "@/modules/dashboard/roles/schema.ts";
import { XP_CURVE_PRESETS } from "@/modules/xp/xp-curve.ts";
import { Time } from "@/utils/time.ts";

const text = (minLength: number, maxLength: number) => fc.string({ maxLength, minLength });
const url = text(10, 40);
const id = fc.uuid();
const message = fc.option(text(10, 60));
const minutes = (max: number) => fc.option(fc.integer({ max, min: 1 }).map((count) => count * Time.Minutes));

const anyEmbed: fc.Arbitrary<Embed> = fc.record(
	{
		author: fc.record({ icon_url: url, name: text(1, 20), url }, { requiredKeys: ["name"] }),
		color: fc.nat(0xffffff),
		description: text(1, 40),
		fields: fc.array(fc.record({ inline: fc.boolean(), name: text(1, 20), value: text(1, 20) }), {
			maxLength: 3,
			minLength: 1,
		}),
		footer: fc.record({ icon_url: url, text: text(1, 20) }, { requiredKeys: ["text"] }),
		image: fc.record({ url }),
		thumbnail: fc.record({ url }),
		title: text(1, 20),
		url,
	},
	{ requiredKeys: ["color", "title"] },
);

const anyLevelingSettings = fc
	.record({
		accentColour: fc.nat(0xffffff).map((color) => `#${color.toString(16).padStart(6, "0")}`),
		autoResetLevels: fc.constantFrom(...Object.values(AutoResetLevels)),
		channel: anySnowflake,
		leaderboardVisibility: fc.constantFrom(...Object.values(LeaderboardVisibility)),
		levels: fc.boolean(),
		noRoleRewardRoles: anySnowflakes(10),
		noTopXpRoles: anySnowflakes(10),
		noXpRoles: anySnowflakes(5),
		syncRoleRewardsOnJoin: fc.boolean(),
		topXpRole: fc.option(anySnowflake),
		vanity: fc.option(fc.stringMatching(/^[\da-z]{2,32}$/)),
		xp: fc.tuple(fc.integer({ max: 1000, min: 1 }), fc.integer({ max: 1000, min: 1 })),
		xpAnnounceChannelType: fc.constantFrom(...Object.values(XpAnnouncementChannelType)),
		xpAnnounceLevels: fc.array(fc.integer({ max: 100, min: 1 })),
		xpAnnounceMinimumLevel: fc.nat(500),
		xpAnnounceMultipleOf: fc.option(fc.integer({ max: 250, min: 1 })),
		xpAnnounceOnlyXpRoles: fc.boolean(),
		xpChannelMode: fc.constantFrom(...Object.values(XpChannelMode)),
		xpChannels: anySnowflakes(10),
		xpCurve: fc.constantFrom<number[][]>(...Object.values(XP_CURVE_PRESETS).map((curve) => [...curve])),
		xpDisallowedPrefixes: fc.array(text(0, 25), { maxLength: 10 }),
		xpFromCommands: fc.boolean(),
		xpGainInterval: fc.integer({ max: 24 * Time.Hours, min: 10 * Time.Seconds }),
		xpInThreads: fc.boolean(),
		xpMessage: message,
		xpMessageEmbed: fc.option(anyEmbed),
		xpRoleRewards: fc
			.uniqueArray(
				fc.record({
					id,
					level: fc.integer({ max: 10_000, min: 1 }),
					roleIds: anySnowflakes(3, 1),
					stack: fc.boolean(),
				}),
				{ selector: ({ level }) => level },
			)
			.map((rewards) => rewards.toSorted((a, b) => a.level - b.level)),
	})
	.map(({ channel, xp, ...settings }) => ({
		...settings,
		xpAnnounceChannel: settings.xpAnnounceChannelType === XpAnnouncementChannelType.Custom ? channel : null,
		xpPerMessageMax: Math.max(...xp),
		xpPerMessageMin: Math.min(...xp),
	}));

const anyMilestonesSettings = fc.record({
	milestonesChannel: fc.option(anySnowflake),
	milestonesInterval: fc.integer({ max: 20_000, min: 20 }).map((fives) => fives * 5),
	milestonesMessage: message,
	milestonesRoles: anySnowflakes(5),
	storeMilestones: fc.boolean(),
});

const anyMultipliersSettings = fc.record({
	prioritiseMultiplierRoleHierarchy: fc.boolean(),
	voteBoostedXp: fc.boolean(),
	xpGlobalMultiplier: fc.integer({ max: 500, min: 1 }).map((hundredths) => hundredths / 100),
	xpMultipliers: fc
		.uniqueArray(
			fc.record({
				id,
				multiplier: fc.integer({ max: 500, min: 1 }).map((hundredths) => hundredths / 100),
				targets: anySnowflakes(5, 1),
				type: fc.constantFrom(...Object.values(XpMultiplierType)),
			}),
			{ maxLength: 5, selector: ({ multiplier, type }) => `${type} ${multiplier}` },
		)
		.map((multipliers) => multipliers.toSorted((a, b) => a.multiplier - b.multiplier)),
});

const anyRolesSettings = fc.record({
	autoRole: anySnowflakes(5),
	autoRoleFlags: fc.uniqueArray(
		fc.record({ flagId: fc.constantFrom(...Object.values(UserFlags)), id, roleIds: anySnowflakes(5, 1) }),
		{ maxLength: 5, selector: ({ flagId }) => flagId },
	),
	autoRoleTimeout: minutes(30),
	mentionCooldown: minutes(6 * 60),
	mentionCooldownRoles: anySnowflakes(10),
});

// What a page loads is a `GuildSettings`, of which it reads its own settings only
const asLoaded = (settings: object) => settings as GuildSettings;

describe("a page saved without an edit keeps every setting as it was", () => {
	it("on the leveling page", async () => {
		await fc.assert(
			fc.property(anyLevelingSettings, fc.boolean(), (settings, premium) => {
				expect(parse(levelingSchema(premium), levelingValues(asLoaded(settings), false))).toEqual(settings);
			}),
		);
	});

	it("on the milestones page", async () => {
		await fc.assert(
			fc.property(anyMilestonesSettings, fc.boolean(), (settings, premium) => {
				expect(parse(milestonesSchema(premium), milestonesValues(asLoaded(settings)))).toEqual(settings);
			}),
		);
	});

	it("on the multipliers page", async () => {
		await fc.assert(
			fc.property(anyMultipliersSettings, fc.boolean(), (settings, premium) => {
				expect(parse(multipliersSchema(premium), multipliersValues(asLoaded(settings)))).toEqual(settings);
			}),
		);
	});

	it("on the roles page", async () => {
		await fc.assert(
			fc.property(anyRolesSettings, fc.boolean(), (settings, premium) => {
				expect(parse(rolesSchema(premium), rolesValues(asLoaded(settings)))).toEqual(settings);
			}),
		);
	});
});
