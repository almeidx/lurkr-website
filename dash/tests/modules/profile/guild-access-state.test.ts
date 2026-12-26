import { describe, expect, it } from "vitest";
import { type ApiKey, ApiKeyPermission } from "@/modules/profile/api-types.ts";
import { guildAccessStatuses, withGuildAccess } from "@/modules/profile/guild-access-state.ts";

const GUILD = "100000000000000001";
const OTHER_GUILD = "100000000000000002";

function apiKey(id: string, ...guildIds: string[]): ApiKey {
	const createdAt = "2026-01-01T00:00:00.000Z";
	return {
		createdAt,
		expiresAt: null,
		guildAccess: guildIds.map((guildId) => ({ createdAt, guildId })),
		id,
		lastUsedAt: null,
		name: id,
		permission: ApiKeyPermission.Read,
	};
}

function guildIds(keys: readonly ApiKey[]) {
	return keys.map((key) => key.guildAccess.map((access) => access.guildId));
}

describe("guild access statuses", () => {
	it("shows a running write over the saved access, whether or not the list tells it already", () => {
		const { guildAccess } = apiKey("key", GUILD);
		const statuses = guildAccessStatuses(guildAccess, [
			{ guildId: GUILD, hasAccess: false },
			{ guildId: OTHER_GUILD, hasAccess: true },
		]);

		expect([statuses.get(GUILD), statuses.get(OTHER_GUILD)]).toEqual(["turningOff", "turningOn"]);
		expect(guildAccessStatuses(guildAccess, [{ guildId: GUILD, hasAccess: true }]).get(GUILD)).toBe("turningOn");
	});
});

describe("keys with a saved write", () => {
	it("counts a server once when the list was read after the write", () => {
		const keys = [apiKey("key", GUILD)];

		expect(guildIds(withGuildAccess(keys, "key", { guildId: GUILD, hasAccess: true }))).toEqual([[GUILD]]);
	});

	it("changes one server of one key", () => {
		const keys = [apiKey("key", GUILD, OTHER_GUILD), apiKey("other key", GUILD)];

		expect(guildIds(withGuildAccess(keys, "key", { guildId: GUILD, hasAccess: false }))).toEqual([
			[OTHER_GUILD],
			[GUILD],
		]);
	});
});
