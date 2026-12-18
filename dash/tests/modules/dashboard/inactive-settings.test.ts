import { describe, expect, it } from "vitest";
import type { InactiveSettings, XpRoleReward } from "@/modules/dashboard/api-types.ts";
import {
	savedInactiveValues,
	type SettingsFormValues,
	settingsFormValues,
	settingsPatch,
	withInactiveItems,
} from "@/modules/dashboard/inactive-settings.ts";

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
	describe("a list", () => {
		const loaded = { autoRole: ["1", "2", "3", "4", "5"], inactive: { autoRole: ["6", "7"] } };

		it("sends a changed list without its inactive values, which the API then deletes", () => {
			const edited = { autoRole: ["1", "2", "3", "4"], inactive: { autoRole: ["7"] } };

			expect(settingsPatch({ autoRole: ["1", "2", "3", "4"] }, loaded, edited)).toEqual({
				autoRole: ["1", "2", "3", "4"],
			});
		});

		it("sends the inactive values that remain of an unchanged list", () => {
			const edited = { autoRole: ["1", "2", "3", "4", "5"], inactive: { autoRole: ["7"] } };

			expect(settingsPatch({ autoRole: ["1", "2", "3", "4", "5"] }, loaded, edited)).toEqual({
				autoRole: ["1", "2", "3", "4", "5"],
				inactive: { autoRole: ["7"] },
			});
		});

		it("sends an empty list when every inactive value was removed", () => {
			const edited = { autoRole: ["1", "2", "3", "4", "5"], inactive: { autoRole: [] } };

			expect(settingsPatch({ autoRole: ["1", "2", "3", "4", "5"] }, loaded, edited)).toEqual({
				autoRole: ["1", "2", "3", "4", "5"],
				inactive: { autoRole: [] },
			});
		});

		it("sends nothing in inactive when neither the list nor its inactive values changed", () => {
			expect(settingsPatch({ autoRole: ["1", "2", "3", "4", "5"] }, loaded, structuredClone(loaded))).toEqual({
				autoRole: ["1", "2", "3", "4", "5"],
			});
		});

		it("sends a list changed back to how it was loaded as unchanged", () => {
			const edited = { autoRole: ["1", "2", "3", "4", "5"], inactive: { autoRole: ["6"] } };

			expect(settingsPatch({ autoRole: ["1", "2", "3", "4", "5"] }, loaded, edited)).toHaveProperty("inactive", {
				autoRole: ["6"],
			});
		});
	});

	describe("the mention cooldown", () => {
		/** The roles page holds the cooldown in minutes. */
		const loaded: SettingsFormValues<{ mentionCooldown: number }> = {
			inactive: { mentionCooldown: 86_400_000 },
			mentionCooldown: 360,
		};

		it("drops the stored cooldown with null when the cooldown is unchanged", () => {
			const edited = { inactive: { mentionCooldown: null }, mentionCooldown: 360 };

			expect(settingsPatch({ mentionCooldown: 21_600_000 }, loaded, edited)).toEqual({
				inactive: { mentionCooldown: null },
				mentionCooldown: 21_600_000,
			});
		});

		it("sends a changed cooldown alone", () => {
			const edited = { inactive: { mentionCooldown: null }, mentionCooldown: 120 };

			expect(settingsPatch({ mentionCooldown: 7_200_000 }, loaded, edited)).toEqual({ mentionCooldown: 7_200_000 });
		});

		it("sends nothing in inactive when the stored cooldown is kept", () => {
			expect(settingsPatch({ mentionCooldown: 21_600_000 }, loaded, structuredClone(loaded))).toEqual({
				mentionCooldown: 21_600_000,
			});
		});
	});

	describe("role rewards", () => {
		const activeRewards = [{ id: "a", level: "1", roleIds: ["10", "11", "12"], stack: true }];
		const savedRewards: XpRoleReward[] = [{ id: "a", level: 1, roleIds: ["10", "11", "12"], stack: true }];
		const loaded = {
			inactive: {
				xpRoleRewards: [
					{ id: "a", level: 1, roleIds: ["13", "14"], stack: true },
					{ id: "z", level: 51, roleIds: ["20", "21", "22", "23"], stack: false },
				],
			},
			xpRoleRewards: activeRewards,
		};

		it("keeps the inactive roles that remain of an active reward, and deletes a removed inactive reward", () => {
			const edited = {
				inactive: { xpRoleRewards: [{ id: "a", level: 1, roleIds: ["13"], stack: true }] },
				xpRoleRewards: structuredClone(activeRewards),
			};

			expect(settingsPatch({ xpRoleRewards: savedRewards }, loaded, edited)).toEqual({
				inactive: { xpRoleRewards: [{ id: "a", level: 1, roleIds: ["13"], stack: true }] },
				xpRoleRewards: savedRewards,
			});
		});

		it("sends changed role rewards alone", () => {
			const changed = [{ id: "a", level: "2", roleIds: ["10", "11", "12"], stack: true }];
			const edited = {
				inactive: { xpRoleRewards: [{ id: "a", level: 1, roleIds: ["13"], stack: true }] },
				xpRoleRewards: changed,
			};
			const saved = [{ id: "a", level: 2, roleIds: ["10", "11", "12"], stack: true }];

			expect(settingsPatch({ xpRoleRewards: saved }, loaded, edited)).toEqual({ xpRoleRewards: saved });
		});

		it("sends nothing in inactive when neither the rewards nor their inactive values changed", () => {
			expect(settingsPatch({ xpRoleRewards: savedRewards }, loaded, structuredClone(loaded))).toEqual({
				xpRoleRewards: savedRewards,
			});
		});
	});

	it("decides for each tiered setting on its own", () => {
		const loaded = {
			inactive: { noXpRoles: ["6"], xpChannels: ["31"] },
			noXpRoles: ["1"],
			xpChannels: ["2"],
		};
		const edited = { inactive: { noXpRoles: [], xpChannels: [] }, noXpRoles: ["1"], xpChannels: ["3"] };

		expect(settingsPatch({ noXpRoles: ["1"], xpChannels: ["3"] }, loaded, edited)).toEqual({
			inactive: { noXpRoles: [] },
			noXpRoles: ["1"],
			xpChannels: ["3"],
		});
	});
});

describe("savedInactiveValues", () => {
	const loaded = {
		autoRole: ["1", "2", "3", "4", "5"],
		inactive: { autoRole: ["6", "7"], mentionCooldown: 86_400_000, noXpRoles: ["8", "9"] },
		mentionCooldown: 21_600_000,
		noXpRoles: ["10"],
	};

	it("holds no inactive values for a setting whose value changed, as the save deleted them", () => {
		const edited = { ...loaded, autoRole: ["1", "2", "3", "4"], mentionCooldown: 3_600_000 };

		expect(savedInactiveValues(loaded, edited)).toEqual({ autoRole: [], mentionCooldown: null, noXpRoles: ["8", "9"] });
	});

	it("holds what remains of the inactive values of a setting whose value is as loaded", () => {
		const edited = { ...loaded, inactive: { ...loaded.inactive, noXpRoles: ["9"] } };

		expect(savedInactiveValues(loaded, edited)).toEqual({
			autoRole: ["6", "7"],
			mentionCooldown: 86_400_000,
			noXpRoles: ["9"],
		});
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
