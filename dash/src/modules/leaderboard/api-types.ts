import type { Guild } from "@/modules/dashboard/api-types.ts";
import type { Multiplier } from "@/modules/leaderboard/multiplier.tsx";
import type { RoleReward } from "@/modules/leaderboard/role-reward.tsx";
import type { Snowflake } from "@/utils/discord-cdn.ts";

export interface GetLevelsResponse {
	guild: Omit<Guild, "channels" | "emojis" | "roles">;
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

interface Level {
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
