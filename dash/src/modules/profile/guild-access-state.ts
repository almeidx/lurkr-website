import type { ApiKey } from "@/modules/profile/api-types.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export type GuildAccessStatus = "off" | "on" | "turningOff" | "turningOn";

/** A change to a key's access to one server. */
export interface GuildAccessWrite {
	readonly guildId: Snowflake;
	readonly hasAccess: boolean;
}

/** Each server's status, from the access that is saved and the writes still running. A server left out is `off`. */
export function guildAccessStatuses(
	saved: ApiKey["guildAccess"],
	writes: readonly GuildAccessWrite[],
): ReadonlyMap<Snowflake, GuildAccessStatus> {
	const statuses = new Map<Snowflake, GuildAccessStatus>();
	for (const { guildId } of saved) statuses.set(guildId, "on");
	for (const { guildId, hasAccess } of writes) statuses.set(guildId, hasAccess ? "turningOn" : "turningOff");
	return statuses;
}

/** The keys once `write` to the key `keyId` is saved. The list may have been read after the write, and tell it already. */
export function withGuildAccess(
	keys: readonly ApiKey[],
	keyId: string,
	{ guildId, hasAccess }: GuildAccessWrite,
): ApiKey[] {
	return keys.map((key) => {
		if (key.id !== keyId) return key;

		const guildAccess = key.guildAccess.filter((access) => access.guildId !== guildId);
		if (hasAccess) guildAccess.push({ createdAt: new Date().toISOString(), guildId });
		return { ...key, guildAccess };
	});
}
