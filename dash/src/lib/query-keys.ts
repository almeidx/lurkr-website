import type { Snowflake } from "@/utils/snowflake.ts";

/**
 * The roots of the dashboard's query keys. A key starts with the resource, then its ids, and a key under another is
 * built from it: the shorter key is the prefix a write invalidates to reach everything under it. Each module builds its
 * own keys from these, beside the query options that use them.
 */
export const queryKeys = {
	/** The signed-in user, and everything that is theirs: their servers, API keys, background and plan. */
	currentUser: () => ["users", "@me"] as const,
	/** Everything of a guild's dashboard. */
	guild: (guildId: Snowflake) => ["guilds", guildId] as const,
	/** Every leaderboard, each keyed by its guild's id or its vanity. */
	levels: () => ["levels"] as const,
};
