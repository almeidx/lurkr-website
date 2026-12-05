import { createServerFn } from "@tanstack/react-start";
import { api } from "@/lib/api.ts";
import { getCurrentUser } from "@/lib/auth.ts";
import type { ApiKeyPermission } from "@/lib/guild.ts";
import { assertGuildId, orGuildNotFound } from "@/routes/guilds/$guildId/-settings.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

/** The API keys granted access to the guild, and the signed-in user's ID to tell their own keys apart. */
export const getGuildApiKeys = createServerFn()
	.validator((guildId: string) => guildId)
	.handler(async ({ data: guildId }) => {
		assertGuildId(guildId);

		const [{ keys }, user] = await Promise.all([
			orGuildNotFound(api.get(`guilds/${guildId}/keys`).json<{ keys: GuildApiKey[] }>()),
			getCurrentUser(),
		]);

		return { keys, userId: user?.id ?? null };
	});

export interface GuildApiKey {
	/** When the key was granted access to this guild. */
	accessGrantedAt: string;
	createdAt: string;
	id: string;
	lastUsedAt: string | null;
	name: string;
	permission: ApiKeyPermission;
	/** The key's owner. */
	userId: Snowflake;
}
