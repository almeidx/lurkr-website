import type { Snowflake } from "@/utils/discord-cdn.ts";

/**
 * Every query key of the dashboard. A key starts with the resource, then its ids: a shorter key is the prefix of the
 * longer ones under it, which is what a write invalidates to reach them all (`guild` for everything of a guild,
 * `levels` for every leaderboard).
 */
export const queryKeys = {
	currentUser: () => ["users", "@me"] as const,
	guild: (guildId: Snowflake) => ["guilds", guildId] as const,
	guildApiKeys: (guildId: Snowflake) => ["guilds", guildId, "api-keys"] as const,
	guildLevelingExport: (guildId: Snowflake) => ["guilds", guildId, "leveling-export"] as const,
	guildLevelingImport: (guildId: Snowflake) => ["guilds", guildId, "leveling-import"] as const,
	guildMetadata: (guildId: Snowflake) => ["guilds", guildId, "metadata"] as const,
	/** A page of the milestones a guild reached: `request` is the query of the route that lists them. */
	guildMilestones: (guildId: Snowflake, request: object) => ["guilds", guildId, "milestones", request] as const,
	guildOverview: (guildId: Snowflake) => ["guilds", guildId, "overview"] as const,
	guildSettings: (guildId: Snowflake) => ["guilds", guildId, "settings"] as const,
	/** What the bot posts for `request`, the body of the route that renders a guild's templates. */
	guildTemplateRender: (guildId: Snowflake, request: object) => ["guilds", guildId, "templates", request] as const,
	guildTemplates: (guildId: Snowflake) => ["guilds", guildId, "templates"] as const,
	homepage: () => ["homepage"] as const,
	/** A page of the leaderboard of `entry`, a guild's id or its vanity. */
	leaderboard: (entry: string, page: number) => ["levels", entry, page] as const,
	leaderboardMember: (entry: string) => ["levels", entry, "me"] as const,
	levels: () => ["levels"] as const,
	status: () => ["status"] as const,
	/** The user's servers with Lurkr in them that they administer. */
	userAdminGuilds: () => ["users", "@me", "guilds", "admin"] as const,
	userApiKeys: () => ["users", "@me", "keys"] as const,
	userBackground: () => ["users", "@me", "background"] as const,
	userGuilds: () => ["users", "@me", "guilds"] as const,
	/** The user's servers with leveling turned on. */
	userLevelingGuilds: () => ["users", "@me", "guilds", "leveling-enabled"] as const,
	userPremium: () => ["users", "@me", "premium"] as const,
	vanityAvailability: (vanity: string) => ["vanity", vanity] as const,
};
