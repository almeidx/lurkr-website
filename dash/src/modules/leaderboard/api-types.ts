import type { Channel, Role } from "@/utils/discord.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export interface GetLevelsResponse {
	guild: {
		icon: string | null;
		id: Snowflake;
		name: string;
		nsfw: boolean;
	};
	isManager: boolean;
	vanity: string | null;
	levels: Level[];
	multipliers: Multiplier[];
	roleRewards: RoleReward[];
	/** The guild's XP curve: `xpCurve[i]` is the coefficient of `level^i`. */
	xpCurve: number[];
	xpGainInterval: number;
	xpGlobalMultiplier: number;
	xpPerMessageMax: number;
	xpPerMessageMin: number;
}

export interface Level {
	readonly level: number;
	readonly messageCount: number;
	readonly nextLevelXp: number;
	readonly progress: number;
	readonly rank: number;
	readonly user: {
		accentColour: `#${string}` | null;
		avatar: string | null;
		discriminator: string;
		username: string;
	};
	readonly userId: Snowflake;
	readonly xp: number;
}

export interface RoleReward {
	readonly id: string;
	readonly level: number;
	readonly roles: Role[];
}

/** What multiplies the XP of a message: in some channels, or from members with some roles. */
export type Multiplier = {
	readonly id: string;
	readonly multiplier: number;
} & ({ readonly targets?: Channel[]; readonly type: "Channel" } | { readonly targets?: Role[]; readonly type: "Role" });

/** What a save of a member's XP answers with. */
export type UpdatedLevel = Pick<Level, "level" | "messageCount" | "xp">;

/** What a leaderboard's head is described from, which the API gives without a user. */
export interface LevelsGuildMetadataResponse {
	readonly name: string;
	readonly approximateLevelsCount: number;
}

/** A server with leveling on that the signed-in user is in. */
export interface LeaderboardGuild {
	icon: string | null;
	id: Snowflake;
	name: string;
	vanity: string | null;
}

/** The signed-in user's messages that earned XP in a server, a day at a time. */
export type GetMyMonthlyProgressResponse = {
	date: `${number}-${number}-${number}`;
	value: number;
	updateCount: number;
}[];
