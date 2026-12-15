import type { Snowflake } from "@/utils/discord-cdn.ts";

/**
 * Every query key of the dashboard. A key starts with the resource, then its ids, and a key under another is built
 * from it: the shorter key is the prefix a write invalidates to reach everything under it (`guild` for everything of a
 * guild, `guildMemberCounts` for every page of its counts, `levels` for every leaderboard).
 */
export const queryKeys = {
	currentUser: () => ["users", "@me"] as const,
	guild: (guildId: Snowflake) => ["guilds", guildId] as const,
	guildApiKeys: (guildId: Snowflake) => [...queryKeys.guild(guildId), "api-keys"] as const,
	guildLevelingExport: (guildId: Snowflake) => [...queryKeys.guild(guildId), "leveling-export"] as const,
	guildLevelingImport: (guildId: Snowflake) => [...queryKeys.guild(guildId), "leveling-import"] as const,
	guildMemberCounts: (guildId: Snowflake) => [...queryKeys.guild(guildId), "member-counts"] as const,
	/** A page of a guild's member counts, cut at the day `until` when it is not page 1. */
	guildMemberCountsPage: (guildId: Snowflake, page: number, until?: string) =>
		[...queryKeys.guildMemberCounts(guildId), page, until] as const,
	guildMetadata: (guildId: Snowflake) => [...queryKeys.guild(guildId), "metadata"] as const,
	guildOverview: (guildId: Snowflake) => [...queryKeys.guild(guildId), "overview"] as const,
	guildSettings: (guildId: Snowflake) => [...queryKeys.guild(guildId), "settings"] as const,
	/** What the bot posts for `request`, the body of the route that renders a guild's templates. */
	guildTemplateRender: (guildId: Snowflake, request: object) =>
		[...queryKeys.guildTemplates(guildId), request] as const,
	guildTemplates: (guildId: Snowflake) => [...queryKeys.guild(guildId), "templates"] as const,
	homepage: () => ["homepage"] as const,
	/** A page of the leaderboard of `entry`, a guild's id or its vanity. */
	leaderboard: (entry: string, page: number) => [...queryKeys.levels(), entry, page] as const,
	leaderboardMember: (entry: string) => [...queryKeys.levels(), entry, "me"] as const,
	levels: () => ["levels"] as const,
	status: () => ["status"] as const,
	/** The user's servers with Lurkr in them that they administer. */
	userAdminGuilds: () => [...queryKeys.userGuilds(), "admin"] as const,
	userApiKeys: () => [...queryKeys.currentUser(), "keys"] as const,
	userBackground: () => [...queryKeys.currentUser(), "background"] as const,
	userGuilds: () => [...queryKeys.currentUser(), "guilds"] as const,
	/** The user's servers with leveling turned on. */
	userLevelingGuilds: () => [...queryKeys.userGuilds(), "leveling-enabled"] as const,
	userPremium: () => [...queryKeys.currentUser(), "premium"] as const,
	vanityAvailability: (vanity: string) => ["vanity", vanity] as const,
};
