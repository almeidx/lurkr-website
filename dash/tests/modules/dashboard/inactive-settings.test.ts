import { parse } from "valibot";
import { describe, expect, it } from "vitest";
import type { GuildSettings, InactiveSettings } from "@/modules/dashboard/api-types.ts";
import {
	loadedSettings,
	savedInactiveValues,
	settingsFormValues,
	settingsPatch,
	unsentInactiveValues,
	withInactiveItems,
} from "@/modules/dashboard/inactive-settings.ts";
import { levelingSchema, type LevelingValues, levelingValues } from "@/modules/dashboard/leveling/schema.ts";

const NONE: InactiveSettings = {
	autoPublishChannels: [],
	autoRole: [],
	mentionCooldown: null,
	milestonesRoles: [],
	noRoleRewardRoles: [],
	noTopXpRoles: [],
	noXpRoles: [],
	xpChannels: [],
	xpDisallowedPrefixes: [],
	xpMultipliers: [],
	xpRoleRewards: [],
};

describe("settingsFormValues", () => {
	it("holds the inactive values of the form's own tiered settings only", () => {
		const values = settingsFormValues(
			{ autoRole: ["1"], autoRoleTimeout: 0 },
			{ ...NONE, autoRole: ["6", "7"], noXpRoles: ["8"] },
		);

		expect(values).toEqual({ autoRole: ["1"], autoRoleTimeout: 0, inactive: { autoRole: ["6", "7"] } });
	});
});

describe("settingsPatch", () => {
	it("sends the edited settings only", () => {
		const loaded = { autoRole: ["1"], autoRoleTimeout: null, mentionCooldownRoles: ["2"] };

		expect(settingsPatch(loaded, { ...loaded, autoRoleTimeout: 60_000 }, {}, {})).toEqual({ autoRoleTimeout: 60_000 });
	});

	it("is empty when nothing was edited, or an edit was undone", () => {
		const loaded = { autoRole: ["1"], xpRoleRewards: [{ id: "a", level: 1, roleIds: ["10"], stack: true }] };
		const inactive = { autoRole: ["6"], xpRoleRewards: [] };

		expect(settingsPatch(loaded, structuredClone(loaded), inactive, structuredClone(inactive))).toEqual({});
	});

	describe("the inactive values of a setting", () => {
		const loaded = { autoRole: ["1", "2"], mentionCooldown: 21_600_000 };
		const inactive: Partial<InactiveSettings> = { autoRole: ["6", "7"], mentionCooldown: 86_400_000 };

		it("are not sent with a changed one, as the API deletes them", () => {
			expect(settingsPatch(loaded, { ...loaded, autoRole: ["1"] }, inactive, { ...inactive, autoRole: ["7"] })).toEqual(
				{
					autoRole: ["1"],
				},
			);
		});

		it("are sent without it when some were removed", () => {
			expect(settingsPatch(loaded, loaded, inactive, { ...inactive, autoRole: ["7"] })).toEqual({
				inactive: { autoRole: ["7"] },
			});
		});

		it("are sent as none when all were removed", () => {
			expect(settingsPatch(loaded, loaded, inactive, { autoRole: [], mentionCooldown: null })).toEqual({
				inactive: { autoRole: [], mentionCooldown: null },
			});
		});

		it("are decided for each setting on its own", () => {
			const edited = { ...loaded, mentionCooldown: 7_200_000 };

			expect(settingsPatch(loaded, edited, inactive, { autoRole: [], mentionCooldown: null })).toEqual({
				inactive: { autoRole: [] },
				mentionCooldown: 7_200_000,
			});
		});
	});

	describe("settings read together", () => {
		const loaded = {
			xpAnnounceChannel: "40",
			xpAnnounceChannelType: "Custom",
			xpChannelMode: "Blacklist",
			xpChannels: ["30", "31"],
		} as const satisfies Partial<GuildSettings>;

		it("sends the mode with a changed list of channels, which another mode would turn around", () => {
			expect(settingsPatch(loaded, { ...loaded, xpChannels: ["30"] }, {}, {})).toEqual({
				xpChannelMode: "Blacklist",
				xpChannels: ["30"],
			});
		});

		it("leaves the list of channels alone when only the mode changed", () => {
			expect(settingsPatch(loaded, { ...loaded, xpChannelMode: "Whitelist" }, {}, {})).toEqual({
				xpChannelMode: "Whitelist",
			});
		});

		it("sends the type with a changed announcement channel, which another type would not use", () => {
			expect(settingsPatch(loaded, { ...loaded, xpAnnounceChannel: "41" }, {}, {})).toEqual({
				xpAnnounceChannel: "41",
				xpAnnounceChannelType: "Custom",
			});
		});
	});
});

describe("what a save of the leveling page sends", () => {
	const stored = {
		accentColour: null,
		autoResetLevels: "Leave",
		leaderboardVisibility: "Public",
		levels: true,
		noRoleRewardRoles: [],
		noTopXpRoles: [],
		noXpRoles: [],
		syncRoleRewardsOnJoin: false,
		topXpRole: null,
		vanity: null,
		xpAnnounceChannel: null,
		xpAnnounceChannelType: "SameChannel",
		xpAnnounceLevels: [],
		xpAnnounceMinimumLevel: 0,
		xpAnnounceMultipleOf: null,
		xpAnnounceOnlyXpRoles: false,
		xpChannelMode: "Blacklist",
		xpChannels: [],
		xpCurve: [100, 50, 50],
		xpDisallowedPrefixes: [],
		xpFromCommands: false,
		xpGainInterval: 60_000,
		xpInThreads: true,
		xpMessage: null,
		// Without a colour and the field's `inline`, which the form adds
		xpMessageEmbed: { fields: [{ name: "Level", value: "{level}" }], title: "Level up!" },
		xpPerMessageMax: 40,
		xpPerMessageMin: 15,
		// Not in the order of their levels, which a save puts them in
		xpRoleRewards: [
			{ id: "b", level: 10, roleIds: ["223456789012345678"], stack: true },
			{ id: "a", level: 5, roleIds: ["123456789012345678"], stack: true },
		],
	} as unknown as GuildSettings;

	function patch(edits: Partial<LevelingValues>, settings = stored) {
		const values = levelingValues(settings, true);
		const schema = levelingSchema(false);

		return settingsPatch(loadedSettings(schema, values, settings), parse(schema, { ...values, ...edits }), {}, {});
	}

	it("is nothing for what the form only shows or stores in another way", () => {
		expect(patch({})).toEqual({});
	});

	it("is nothing for the same number typed in another way", () => {
		expect(patch({ xpPerMessageMax: "040" })).toEqual({});
	});

	it("is the whole embed for an edit of one of its texts", () => {
		const { xpMessageEmbed } = levelingValues(stored, true);

		expect(patch({ xpMessageEmbed: { ...xpMessageEmbed, title: "Well done!" } })).toEqual({
			xpMessageEmbed: {
				color: expect.any(Number),
				fields: [{ inline: false, name: "Level", value: "{level}" }],
				title: "Well done!",
			},
		});
	});

	it("is only what was edited when a stored value has to be put right first", () => {
		const settings: GuildSettings = { ...stored, xpAnnounceChannelType: "Custom" };

		expect(patch({ xpAnnounceChannel: "323456789012345678" }, settings)).toEqual({
			xpAnnounceChannel: "323456789012345678",
			xpAnnounceChannelType: "Custom",
		});
	});
});

describe("savedInactiveValues", () => {
	const loaded = { autoRole: ["1", "2"], mentionCooldown: 21_600_000, noXpRoles: ["3"] };
	const inactive: Partial<InactiveSettings> = {
		autoRole: ["6", "7"],
		mentionCooldown: 86_400_000,
		noXpRoles: ["8", "9"],
	};

	it("holds none for the settings that were changed, as the save deleted them, and the others as they are", () => {
		const patch = { autoRole: ["1"], mentionCooldown: 3_600_000 };

		expect(savedInactiveValues(loaded, patch, inactive, { ...inactive, noXpRoles: ["9"] })).toEqual({
			autoRole: [],
			mentionCooldown: null,
			noXpRoles: ["9"],
		});
	});

	it("holds those that were loaded for a setting that was sent as it was loaded", () => {
		const edited = { ...inactive, mentionCooldown: null };

		expect(savedInactiveValues(loaded, { mentionCooldown: 21_600_000 }, inactive, edited)).toEqual(inactive);
	});
});

describe("unsentInactiveValues", () => {
	const loaded: Partial<InactiveSettings> = { autoRole: ["6", "7", "8"], mentionCooldown: 86_400_000 };
	const edited: Partial<InactiveSettings> = { autoRole: ["7", "8"], mentionCooldown: null };

	it("keeps the removals the API still holds the values of", () => {
		expect(unsentInactiveValues(loaded, edited, loaded)).toEqual(edited);
	});

	it("has nothing to remove when the save left none", () => {
		const none: Partial<InactiveSettings> = { autoRole: [], mentionCooldown: null };

		expect(unsentInactiveValues(loaded, edited, none)).toEqual(none);
	});

	it("shows what another admin stored or removed meanwhile", () => {
		const saved: Partial<InactiveSettings> = { autoRole: ["6", "8", "9"], mentionCooldown: 43_200_000 };

		expect(unsentInactiveValues(loaded, edited, saved)).toEqual({ autoRole: ["8", "9"], mentionCooldown: 43_200_000 });
	});

	it("takes the removed items out of each row, and a row left without any", () => {
		const row = { level: 1, stack: true };
		const rewards: Partial<InactiveSettings> = {
			xpRoleRewards: [
				{ ...row, id: "a", roleIds: ["10", "11"] },
				{ ...row, id: "b", roleIds: ["20"] },
				{ ...row, id: "c", roleIds: ["30"] },
			],
		};
		const kept = {
			xpRoleRewards: [
				{ ...row, id: "a", roleIds: ["11"] },
				{ ...row, id: "c", roleIds: ["30"] },
			],
		};
		const saved = {
			xpRoleRewards: [
				{ ...row, id: "a", roleIds: ["10", "11", "12"] },
				{ ...row, id: "b", roleIds: ["20"] },
				{ ...row, id: "d", roleIds: ["40"] },
			],
		};

		expect(unsentInactiveValues(rewards, kept, saved)).toEqual({
			xpRoleRewards: [
				{ ...row, id: "a", roleIds: ["11", "12"] },
				{ ...row, id: "d", roleIds: ["40"] },
			],
		});
	});

	it("takes the removed channels out of a multiplier", () => {
		const multiplier = { id: "a", multiplier: 2, type: "Channel" } as const;
		const multipliers = (targets: string[]): Partial<InactiveSettings> => ({
			xpMultipliers: [{ ...multiplier, targets }],
		});

		expect(
			unsentInactiveValues(multipliers(["30", "31"]), multipliers(["31"]), multipliers(["30", "31", "32"])),
		).toEqual(multipliers(["31", "32"]));
	});
});

describe("withInactiveItems", () => {
	const rows = [
		{ id: "a", level: 1, roleIds: ["13", "14"], stack: true },
		{ id: "z", level: 51, roleIds: ["20"], stack: false },
	];

	it("replaces the inactive items of one row", () => {
		expect(withInactiveItems(rows, "a", "roleIds", ["14"])).toEqual([
			{ id: "a", level: 1, roleIds: ["14"], stack: true },
			{ id: "z", level: 51, roleIds: ["20"], stack: false },
		]);
	});

	it("drops a row left without inactive items", () => {
		expect(withInactiveItems(rows, "a", "roleIds", [])).toEqual([
			{ id: "z", level: 51, roleIds: ["20"], stack: false },
		]);
	});
});
