import { anySnowflakes } from "@tests/helpers/arbitraries.ts";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type GuildSettings, XpChannelMode, type XpRoleReward } from "@/modules/dashboard/api-types.ts";
import { settingsPatch, unsentInactiveValues } from "@/modules/dashboard/inactive-settings.ts";
import { type LastSave, saveStatus } from "@/modules/dashboard/settings-save-state.ts";

type Settings = Pick<GuildSettings, "levels" | "noXpRoles" | "vanity" | "xpChannelMode" | "xpChannels">;

// Few values, so that an edit often puts back what was loaded
const anyRoles = fc.uniqueArray(fc.constantFrom("1", "2", "3"));
const anySettings: fc.Arbitrary<Settings> = fc.record({
	levels: fc.boolean(),
	noXpRoles: anyRoles,
	vanity: fc.constantFrom(null, "lurkr"),
	xpChannelMode: fc.constantFrom(...Object.values(XpChannelMode)),
	xpChannels: anyRoles,
});

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

describe("a save", () => {
	it("stores every edit, and leaves what another admin changed meanwhile", async () => {
		await fc.assert(
			fc.property(anySettings, anySettings, anySettings, (loaded, edited, theirs) => {
				const saved = { ...theirs, ...settingsPatch(loaded, edited, {}, {}) };

				for (const key of Object.keys(loaded) as (keyof Settings)[]) {
					// The list of channels means nothing without its mode, which goes with it
					const isSent =
						!isSame(edited[key], loaded[key]) ||
						(key === "xpChannelMode" && !isSame(edited.xpChannels, loaded.xpChannels));

					expect(saved[key]).toEqual(isSent ? edited[key] : theirs[key]);
				}
			}),
		);
	});

	it("is announced for exactly as long as the form holds what it was about", async () => {
		await fc.assert(
			fc.property(anySettings, anySettings, fc.constantFrom("failed", "saved"), (values, edited, status) => {
				const lastSave: LastSave = { status, untrackedMentionedRoleIds: [], values };

				expect(saveStatus({ isSubmitting: false, values: edited }, lastSave)).toBe(
					isSame(edited, values) ? status : "idle",
				);
			}),
		);
	});
});

describe("the inactive role rewards after a save", () => {
	const anyRewards: fc.Arbitrary<XpRoleReward[]> = fc.uniqueArray(
		fc.record({
			id: fc.constantFrom("a", "b", "c"),
			level: fc.constant(1),
			roleIds: fc.uniqueArray(fc.constantFrom("1", "2", "3"), { minLength: 1 }),
			stack: fc.constant(true),
		}),
		{ selector: ({ id }) => id },
	);
	const rolesOf = (rewards: readonly XpRoleReward[]) =>
		rewards.flatMap(({ id, roleIds }) => roleIds.map((roleId) => `${id} ${roleId}`));

	it("are what the API holds, without those removed in the form", async () => {
		await fc.assert(
			fc.property(anyRewards, fc.func(fc.boolean()), anyRewards, (loaded, isKept, saved) => {
				const edited = loaded
					.map((reward) => ({ ...reward, roleIds: reward.roleIds.filter((roleId) => isKept(reward.id, roleId)) }))
					.filter(({ roleIds }) => roleIds.length > 0);
				const { xpRoleRewards } = unsentInactiveValues(
					{ xpRoleRewards: loaded },
					{ xpRoleRewards: edited },
					{ xpRoleRewards: saved },
				);

				const removed = new Set(rolesOf(loaded)).difference(new Set(rolesOf(edited)));
				expect(rolesOf(xpRoleRewards)).toEqual(rolesOf(saved).filter((role) => !removed.has(role)));
				expect(xpRoleRewards.every(({ roleIds }) => roleIds.length > 0)).toBe(true);
			}),
		);
	});
});

it("does not take the order of a list for the same list, as the API stores it", async () => {
	await fc.assert(
		fc.property(anySnowflakes(5, 2), (autoRole) => {
			const edited = { autoRole: autoRole.toReversed() };
			expect(settingsPatch({ autoRole }, edited, {}, {})).toEqual(edited);
		}),
	);
});
