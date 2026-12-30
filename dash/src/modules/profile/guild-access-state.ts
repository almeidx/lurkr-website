import type { ApiKey } from "@/modules/profile/api-types.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

type GuildAccessStatus = "off" | "on" | "turningOff" | "turningOn";

/** A change to a key's access to one server. */
export interface GuildAccessWrite {
	readonly guildId: Snowflake;
	readonly hasAccess: boolean;
}

/** A server's status, from whether its access is saved and the write to it that still runs, if one does. */
export function guildAccessStatus(isSaved: boolean, write: GuildAccessWrite | undefined): GuildAccessStatus {
	if (write) return write.hasAccess ? "turningOn" : "turningOff";
	return isSaved ? "on" : "off";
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
