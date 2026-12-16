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

export interface Multiplier {
	readonly id: string;
	readonly multiplier: number;
	readonly targets: Channel[] | Role[];
	readonly type: "Channel" | "Role";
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
